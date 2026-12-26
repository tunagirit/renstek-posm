//! Renstek POSM — cihaz uygulaması.
//! Açılışta kendi bağlantı ekranını gösterir; Renstek Server'ın adresi girilince (ya da ağda bulununca)
//! uygulamayı doğrudan sunucudan açar. Arayüz sunucudan geldiği için sunucu güncellenince uygulama da güncellenir.
use serde::Serialize;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::time::Duration;
use tauri::{AppHandle, Emitter, WebviewUrl, WebviewWindowBuilder};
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

/// Bu cihazın kurulum dosyası türü (sunucudaki /api/apps "platform" alanı):
/// android (.apk), windows (-setup.exe), macos (.dmg), linux (.AppImage), linux-deb (.deb, kendiliğinden güncellenemez)
fn platform() -> &'static str {
    if cfg!(target_os = "android") { "android" }
    else if cfg!(target_os = "ios") { "ios" }
    else if cfg!(windows) { "windows" }
    else if cfg!(target_os = "macos") { "macos" }
    else if cfg!(target_os = "linux") { if std::env::var_os("APPIMAGE").is_some() { "linux" } else { "linux-deb" } }
    else { "other" }
}

fn version(app: &AppHandle) -> String { app.package_info().version.to_string() }

/// Uygulama bilgisi (bağlantı ekranı için).
#[tauri::command]
fn info(app: AppHandle) -> serde_json::Value {
    serde_json::json!({ "app": APP, "version": version(&app), "port": DEFAULT_PORT, "platform": platform() })
}

/// "1.10.2" > "1.9.0"; numaralar 0.1.0'dan yeniden başladığı için 0.x.y, eski 1.x.y'den yenidir
fn newer(a: &str, b: &str) -> bool {
    let p = |v: &str| { let v = v.split('.').map(|x| x.parse::<u64>().unwrap_or(0)).collect::<Vec<_>>(); (v[0] == 0 && v.get(1).is_some_and(|m| *m > 0), v) };
    p(a) > p(b)
}

#[derive(Serialize)]
struct Update { current: String, version: String, url: String, size: u64 }

/// Sunucudaki indirilebilir sürümlere bakar; bu uygulamanın daha yeni bir sürümü varsa döndürür.
#[tauri::command]
async fn update_check(app: AppHandle, server: String) -> Result<Option<Update>, String> {
    let sa = parse_addr(&server).await?;
    let body = get(sa, "/api/apps", Duration::from_millis(4000)).await
        .ok_or_else(|| "Sunucudan sürüm bilgisi alınamadı (sunucu güncel mi?)".to_string())?;
    let list: Vec<serde_json::Value> = serde_json::from_str(&body).map_err(|_| "Sunucunun yanıtı okunamadı".to_string())?;
    let short = APP.strip_prefix("renstek-").unwrap_or(APP);
    let cur = version(&app);
    let base = server.trim().trim_end_matches('/').to_string();
    let base = if base.starts_with("http://") || base.starts_with("https://") { base } else { format!("http://{base}") };
    let best = list.iter()
        .filter(|x| x["app"] == short && x["platform"] == platform())
        .filter_map(|x| Some((x["version"].as_str()?.to_string(), x["url"].as_str()?.to_string(), x["size"].as_u64().unwrap_or(0))))
        .max_by(|a, b| if newer(&a.0, &b.0) { std::cmp::Ordering::Greater } else if newer(&b.0, &a.0) { std::cmp::Ordering::Less } else { std::cmp::Ordering::Equal });
    Ok(best.filter(|b| newer(&b.0, &cur)).map(|(version, url, size)| Update { current: cur, version, url: format!("{base}{url}"), size }))
}

/// Dosyayı HTTP/1.0 ile indirir; ilerlemeyi "update-progress" olayıyla (0–100) bildirir.
#[cfg_attr(not(any(windows, target_os = "linux", target_os = "macos")), allow(dead_code))]
async fn download(app: &AppHandle, url: &str, to: &std::path::Path) -> Result<(), String> {
    let rest = url.strip_prefix("http://").ok_or("Yalnızca http adresleri desteklenir")?;
    let (host, path) = rest.split_once('/').map(|(h, p)| (h, format!("/{p}"))).unwrap_or((rest, "/".into()));
    let sa = parse_addr(host).await?;
    let mut s = tokio::time::timeout(Duration::from_secs(10), TcpStream::connect(sa)).await.map_err(|_| "Sunucuya bağlanılamadı")?.map_err(|e| e.to_string())?;
    s.write_all(format!("GET {path} HTTP/1.0\r\nHost: {host}\r\nUser-Agent: renstek-shell\r\nConnection: close\r\n\r\n").as_bytes()).await.map_err(|e| e.to_string())?;
    let mut head = Vec::new();
    let mut b = [0u8; 1];
    while !head.ends_with(b"\r\n\r\n") {
        if s.read(&mut b).await.map_err(|e| e.to_string())? == 0 || head.len() > 16384 { return Err("Sunucu yanıtı okunamadı".into()); }
        head.push(b[0]);
    }
    let head = String::from_utf8_lossy(&head).to_lowercase();
    if head.split_whitespace().nth(1) != Some("200") { return Err(format!("Dosya indirilemedi ({})", head.lines().next().unwrap_or(""))); }
    let total: u64 = head.lines().find_map(|l| l.strip_prefix("content-length:")).and_then(|v| v.trim().parse().ok()).unwrap_or(0);
    let mut f = tokio::fs::File::create(to).await.map_err(|e| e.to_string())?;
    let (mut done, mut last, mut buf) = (0u64, u64::MAX, vec![0u8; 64 * 1024]);
    loop {
        let n = tokio::time::timeout(Duration::from_secs(30), s.read(&mut buf)).await.map_err(|_| "İndirme zaman aşımına uğradı")?.map_err(|e| e.to_string())?;
        if n == 0 { break; }
        f.write_all(&buf[..n]).await.map_err(|e| e.to_string())?;
        done += n as u64;
        if total > 0 { let p = done * 100 / total; if p != last { last = p; let _ = app.emit("update-progress", p); } }
    }
    f.flush().await.map_err(|e| e.to_string())?;
    if total > 0 && done != total { return Err("İndirme yarım kaldı, tekrar deneyin".into()); }
    Ok(())
}

/// Yeni sürümü indirip kurar; ekranda gösterilecek bilgiyi döndürür.
/// Windows: kurulum sessiz-ilerlemeli (/P) çalışır, bitince uygulamayı yeniden açar (/R).
/// Linux (AppImage): dosya yenisiyle değiştirilir, uygulama yeniden açılır.
/// macOS: disk görüntüsü (.dmg) açılır, uygulama Uygulamalar klasörüne sürüklenir.
/// Android'de kurulum Kotlin tarafında (window.RenstekAndroid.install) yapılır.
/// macOS: disk görüntüsündeki yeni .app'i çalışan uygulamanın yerine koyar; uygulamanın yolunu döndürür.
#[cfg(target_os = "macos")]
fn mac_replace(dmg: &std::path::Path) -> Result<std::path::PathBuf, String> {
    use std::process::Command;
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let bundle = exe.ancestors().nth(3).filter(|p| p.extension().map(|x| x == "app").unwrap_or(false)).ok_or("uygulama paketi bulunamadı")?.to_path_buf();
    let dir = bundle.parent().ok_or("uygulama klasörü bulunamadı")?.to_path_buf();
    let name = bundle.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
    let staged = dir.join(format!(".{name}.yeni"));
    let old = dir.join(format!(".{name}.eski"));
    let _ = std::fs::remove_dir_all(&staged);
    let _ = std::fs::remove_dir_all(&old);
    std::fs::create_dir(&staged).map_err(|_| format!("{} klasörüne yazılamıyor", dir.display()))?;
    let _ = std::fs::remove_dir(&staged);
    let mnt = std::env::temp_dir().join(format!("{APP}-update-mnt"));
    let _ = Command::new("hdiutil").args(["detach", "-force"]).arg(&mnt).output();
    let _ = std::fs::create_dir_all(&mnt);
    let st = Command::new("hdiutil").args(["attach", "-nobrowse", "-readonly", "-noautoopen", "-mountpoint"]).arg(&mnt).arg(dmg).output().map_err(|e| e.to_string())?;
    if !st.status.success() { return Err("disk görüntüsü açılamadı".into()); }
    let res = (|| -> Result<(), String> {
        let src = std::fs::read_dir(&mnt).map_err(|e| e.to_string())?.filter_map(|e| e.ok()).map(|e| e.path())
            .find(|p| p.extension().map(|x| x == "app").unwrap_or(false)).ok_or("disk görüntüsünde uygulama yok")?;
        let ok = Command::new("ditto").arg(&src).arg(&staged).status().map_err(|e| e.to_string())?;
        if ok.success() { Ok(()) } else { Err("uygulama kopyalanamadı".into()) }
    })();
    let _ = Command::new("hdiutil").args(["detach", "-force"]).arg(&mnt).output();
    if let Err(e) = res { let _ = std::fs::remove_dir_all(&staged); return Err(e); }
    let _ = Command::new("xattr").args(["-dr", "com.apple.quarantine"]).arg(&staged).output();
    // çalışan uygulamanın paketi taşınabilir; açık dosyaları süreç kapanana kadar geçerli kalır
    std::fs::rename(&bundle, &old).map_err(|e| { let _ = std::fs::remove_dir_all(&staged); format!("eski uygulama taşınamadı: {e}") })?;
    if let Err(e) = std::fs::rename(&staged, &bundle) { let _ = std::fs::rename(&old, &bundle); return Err(format!("yeni uygulama yerleştirilemedi: {e}")); }
    let _ = std::fs::remove_dir_all(&old);
    Ok(bundle)
}

#[tauri::command]
async fn update_install(app: AppHandle, url: String) -> Result<String, String> {
    #[cfg(windows)]
    {
        let file = std::env::temp_dir().join(format!("{APP}-update-setup.exe"));
        download(&app, &url, &file).await?;
        std::process::Command::new(&file).args(["/P", "/R", "/UPDATE"]).spawn().map_err(|e| format!("Kurulum başlatılamadı: {e}"))?;
        app.exit(0);
        Ok("Kuruluyor… Uygulama kurulumdan sonra kendiliğinden yeniden açılır.".into())
    }
    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Ok(target) = std::env::var("APPIMAGE") {
            // AppImage: dosyanın yerine yenisini koy ve yeniden aç
            let tmp = std::path::PathBuf::from(format!("{target}.yeni"));
            download(&app, &url, &tmp).await?;
            std::fs::set_permissions(&tmp, std::fs::Permissions::from_mode(0o755)).map_err(|e| e.to_string())?;
            std::fs::rename(&tmp, &target).map_err(|e| format!("Dosya değiştirilemedi: {e}"))?;
            std::process::Command::new(&target).spawn().map_err(|e| format!("Yeni sürüm açılamadı: {e}"))?;
            app.exit(0);
            return Ok("Yeniden açılıyor…".into());
        }
        // deb paketi: sistemin yönetici şifresi penceresiyle (pkexec) kur ve yeniden aç
        let file = std::env::temp_dir().join(format!("{APP}-update.deb"));
        download(&app, &url, &file).await?;
        let f2 = file.clone();
        let ok = tauri::async_runtime::spawn_blocking(move || std::process::Command::new("pkexec").args(["dpkg", "-i"]).arg(&f2).status())
            .await.map_err(|e| e.to_string())?
            .map_err(|_| format!("Yönetici izni penceresi açılamadı (pkexec yok). Terminalde kurun: sudo dpkg -i {}", file.display()))?;
        if !ok.success() { return Err("Kurulum yapılmadı: yönetici şifresi girilmedi ya da kurulum başarısız oldu".into()); }
        let _ = std::fs::remove_file(&file);
        let exe = std::env::current_exe().map(|p| std::path::PathBuf::from(p.to_string_lossy().trim_end_matches(" (deleted)").to_string())).map_err(|e| e.to_string())?;
        std::process::Command::new(&exe).spawn().map_err(|e| format!("Yeni sürüm açılamadı: {e}"))?;
        app.exit(0);
        Ok("Yeniden açılıyor…".into())
    }
    #[cfg(target_os = "macos")]
    {
        let file = std::env::temp_dir().join(format!("{APP}-update.dmg"));
        download(&app, &url, &file).await?;
        let f2 = file.clone();
        match tauri::async_runtime::spawn_blocking(move || mac_replace(&f2)).await.map_err(|e| e.to_string())? {
            Ok(bundle) => {
                let _ = std::fs::remove_file(&file);
                // bu süreç kapandıktan sonra yeni uygulamayı aç
                std::process::Command::new("sh").arg("-c").arg("sleep 1; open \"$0\"").arg(&bundle).spawn().map_err(|e| format!("Yeni sürüm açılamadı: {e}"))?;
                app.exit(0);
                Ok("Yeniden açılıyor…".into())
            }
            Err(e) => {
                // uygulama klasörüne yazılamıyorsa: disk görüntüsünü aç, kullanıcı sürüklesin
                std::process::Command::new("open").arg(&file).spawn().map_err(|e| format!("Disk görüntüsü açılamadı: {e}"))?;
                Ok(format!("Otomatik değiştirilemedi ({e}). Açılan pencerede uygulamayı <b>Uygulamalar</b> klasörüne sürükleyip eskisini değiştirin, sonra uygulamayı yeniden açın."))
            }
        }
    }
    #[cfg(not(any(windows, target_os = "linux", target_os = "macos")))]
    { let _ = (app, url); Err("Bu cihazda otomatik kurulum yok; dosyayı sunucunun ana sayfasından indirin".into()) }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check, scan, info, update_check, update_install])
        .setup(|app| {
            // Bağlantı ekranının adresi: Windows ve Android'de http://tauri.localhost, diğerlerinde tauri://localhost
            let shell = if cfg!(any(windows, target_os = "android")) { "http://tauri.localhost/" } else { "tauri://localhost/" };
            // Sunucudan açılan sayfalar "Sunucu ayarları"na dönebilsin diye her sayfaya eklenir
            let init = format!(
                "window.RENSTEK_SHELL = Object.freeze({{ url: {:?}, app: {:?}, version: {:?}, platform: {:?}, settings() {{ location.href = {:?}; }}, update() {{ location.href = {:?}; }} }});",
                format!("{shell}#ayarlar"), APP, version(app.handle()), platform(), format!("{shell}#ayarlar"), format!("{shell}#guncelle")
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
        assert!(newer("1.10.0", "1.9.9") && newer("2.0", "1.99.1") && !newer("1.3.0", "1.3.0") && !newer("1.2.9", "1.3.0"));
        assert!(newer("0.1.0", "1.1.4") && !newer("1.1.4", "0.1.0") && newer("0.10.0", "0.9.9") && newer("0.1.10", "0.1.9") && !newer("yok", "1.0.0"));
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
