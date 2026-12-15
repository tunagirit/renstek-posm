//! Renstek POSM — cihaz uygulaması.
//! Açılışta kendi bağlantı ekranını gösterir; Renstek Server'ın adresi girilince (ya da ağda bulununca)
//! uygulamayı doğrudan sunucudan açar. Arayüz sunucudan geldiği için sunucu güncellenince uygulama da güncellenir.
use serde::Serialize;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::time::Duration;
use tauri::{WebviewUrl, WebviewWindowBuilder};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;

/// Sunucuda bu uygulamanın yolu: http://<sunucu>/renstek-posm/
const APP: &str = "renstek-posm";
const DEFAULT_PORT: u16 = 3000;

#[derive(Serialize, Clone)]
struct Found {
    url: String,
    version: String,
    clients: u64,
    name: String,
}

/// Çok küçük HTTP/1.0 GET (yalnızca yerel ağdaki Renstek Server ile konuşmak için).
async fn get(addr: SocketAddr, path: &str, wait: Duration) -> Option<String> {
    let mut s = tokio::time::timeout(wait, TcpStream::connect(addr)).await.ok()?.ok()?;
    let req = format!("GET {path} HTTP/1.0\r\nHost: {addr}\r\nUser-Agent: renstek-shell\r\nConnection: close\r\n\r\n");
    tokio::time::timeout(wait, s.write_all(req.as_bytes())).await.ok()?.ok()?;
    let mut buf = Vec::new();
    tokio::time::timeout(wait * 2, s.read_to_end(&mut buf)).await.ok()?.ok()?;
    let text = String::from_utf8_lossy(&buf).to_string();
    let (head, body) = text.split_once("\r\n\r\n")?;
    head.starts_with("HTTP/1.").then_some(())?;
    head.split_whitespace().nth(1).filter(|c| *c == "200")?;
    Some(body.to_string())
}

/// Adreste Renstek Server var mı? Varsa sürümünü ve işletme adını döndürür.
async fn probe(addr: SocketAddr, wait: Duration) -> Option<Found> {
    let body = get(addr, "/api/health", wait).await?;
    let v: serde_json::Value = serde_json::from_str(&body).ok()?;
    (v.get("app")?.as_str()? == "renstek-server").then_some(())?;
    let name = match get(addr, "/api/setup", wait).await.and_then(|b| serde_json::from_str::<serde_json::Value>(&b).ok()) {
        Some(s) => s.get("name").and_then(|n| n.as_str()).unwrap_or("").to_string(),
        None => String::new(),
    };
    Some(Found {
        url: format!("http://{addr}"),
        version: v.get("version").and_then(|x| x.as_str()).unwrap_or("").to_string(),
        clients: v.get("clients").and_then(|x| x.as_u64()).unwrap_or(0),
        name,
    })
}

/// "192.168.1.40", "192.168.1.40:3000", "http://pi.local:3000/renstek-pos/" → soket adresi
async fn parse_addr(input: &str) -> Result<SocketAddr, String> {
    let s = input.trim();
    let s = s.strip_prefix("http://").or_else(|| s.strip_prefix("https://")).unwrap_or(s);
    let host = s.split('/').next().unwrap_or("").trim();
    if host.is_empty() { return Err("Sunucu adresini yazın (ör. 192.168.1.40)".into()); }
    let with_port = if host.rsplit_once(':').map(|(_, p)| p.parse::<u16>().is_ok()).unwrap_or(false) { host.to_string() } else { format!("{host}:{DEFAULT_PORT}") };
    tokio::net::lookup_host(with_port.clone()).await.map_err(|_| format!("{host} bulunamadı"))?
        .find(|a| a.is_ipv4()).ok_or_else(|| format!("{host} bulunamadı"))
}

/// Girilen adresi dener.
#[tauri::command]
async fn check(addr: String) -> Result<Found, String> {
    let sa = parse_addr(&addr).await?;
    match probe(sa, Duration::from_millis(2500)).await {
        Some(mut f) => {
            // kullanıcının yazdığı ad (ör. pi.local) korunur
            let s = addr.trim();
            let s = s.strip_prefix("http://").or_else(|| s.strip_prefix("https://")).unwrap_or(s);
            let host = s.split('/').next().unwrap_or("");
            f.url = if host.contains(':') { format!("http://{host}") } else { format!("http://{host}:{}", sa.port()) };
            Ok(f)
        }
        None => Err(format!("{sa} adresinde Renstek Server yanıt vermiyor. Sunucu açık mı, aynı ağda mısınız?")),
    }
}

/// Bu cihazın bağlı olduğu yerel ağları (/24) tarar ve Renstek Server'ları bulur.
#[tauri::command]
async fn scan(port: Option<u16>) -> Vec<Found> {
    let port = port.unwrap_or(DEFAULT_PORT);
    let mut targets: Vec<Ipv4Addr> = vec![Ipv4Addr::LOCALHOST];
    for i in if_addrs::get_if_addrs().unwrap_or_default() {
        if i.is_loopback() { continue; }
        let IpAddr::V4(ip) = i.ip() else { continue };
        if !ip.is_private() { continue; }   // yalnızca yerel ağ (192.168.x, 10.x, 172.16–31.x)
        let o = ip.octets();
        for h in 1..=254u8 { let t = Ipv4Addr::new(o[0], o[1], o[2], h); if !targets.contains(&t) { targets.push(t); } }
    }
    let sem = std::sync::Arc::new(tokio::sync::Semaphore::new(96));
    let tasks = targets.into_iter().map(|ip| {
        let sem = sem.clone();
        async move {
            let _p = sem.acquire().await.ok()?;
            probe(SocketAddr::new(IpAddr::V4(ip), port), Duration::from_millis(600)).await
        }
    });
    let mut found: Vec<Found> = futures_util::future::join_all(tasks).await.into_iter().flatten().collect();
    // aynı sunucu hem 127.0.0.1 hem ağ adresiyle bulunursa ağ adresini göster (telefonlar onu kullanır)
    if found.len() > 1 { found.retain(|f| !f.url.starts_with("http://127.0.0.1")); }
    found
}

/// Uygulama bilgisi (bağlantı ekranı için).
#[tauri::command]
fn info() -> serde_json::Value {
    serde_json::json!({ "app": APP, "version": env!("CARGO_PKG_VERSION"), "port": DEFAULT_PORT })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check, scan, info])
        .setup(|app| {
            // Bağlantı ekranının adresi: Windows ve Android'de http://tauri.localhost, diğerlerinde tauri://localhost
            let shell = if cfg!(any(windows, target_os = "android")) { "http://tauri.localhost/" } else { "tauri://localhost/" };
            // Sunucudan açılan sayfalar "Sunucu ayarları"na dönebilsin diye her sayfaya eklenir
            let init = format!(
                "window.RENSTEK_SHELL = Object.freeze({{ url: {:?}, app: {:?}, version: {:?}, settings() {{ location.href = {:?}; }} }});",
                format!("{shell}#ayarlar"), APP, env!("CARGO_PKG_VERSION"), format!("{shell}#ayarlar")
            );
            let w = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into())).initialization_script(&init);
            #[cfg(desktop)]
            let w = w.title(app.package_info().name.clone()).inner_size(1360.0, 860.0).min_inner_size(900.0, 600.0).maximized(true).center();
            w.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("uygulama başlatılamadı");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[tokio::test]
    async fn parses() {
        assert_eq!(parse_addr("127.0.0.1").await.unwrap().port(), 3000);
        assert_eq!(parse_addr("http://127.0.0.1:8080/renstek-pos/").await.unwrap().port(), 8080);
        assert!(parse_addr("  ").await.is_err());
    }
    /// RENSTEK_TEST_PORT verilirse o porttaki gerçek sunucuyla dener.
    #[tokio::test]
    async fn live() {
        let Ok(p) = std::env::var("RENSTEK_TEST_PORT") else { return };
        let port: u16 = p.parse().unwrap();
        let f = check(format!("127.0.0.1:{port}")).await.unwrap();
        println!("check: {} v{} {}", f.url, f.version, f.name);
        let r = scan(Some(port)).await;
        println!("scan: {:?}", r.iter().map(|f| f.url.clone()).collect::<Vec<_>>());
        assert!(!r.is_empty());
        assert!(check(format!("127.0.0.1:{}", port + 1)).await.is_err());
    }
}
