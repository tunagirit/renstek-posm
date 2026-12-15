// Renstek POSM — Android etkinliği. CI'da `tauri android init` sonrası üretilen MainActivity.kt'nin yerine kopyalanır.
// Sayfalara window.RenstekAndroid nesnesini ekler: sunucudaki yeni APK'yı uygulamanın içinde indirip
// Android'in kurulum ekranını açar (aynı imzalı sürüm, ayarlar silinmeden üzerine kurulur).
package com.renstek.posm

import android.content.Intent
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : TauriActivity() {
  private var web: WebView? = null
  @Volatile private var busy = false
  private var lastApk: File? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    web = webView
    webView.addJavascriptInterface(Updater(), "RenstekAndroid")
  }

  private fun js(code: String) = runOnUiThread { web?.evaluateJavascript(code, null) }

  private fun openInstaller(file: File) {
    val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
    val i = Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    runOnUiThread { startActivity(i) }
  }

  inner class Updater {
    @JavascriptInterface
    fun version(): String = packageManager.getPackageInfo(packageName, 0).versionName ?: ""

    @JavascriptInterface
    fun install(url: String) {
      if (!url.startsWith("http://") && !url.startsWith("https://")) return
      lastApk?.let { if (it.exists() && it.name == apkName(url)) { openInstaller(it); js("window.renstekUpdateProgress&&renstekUpdateProgress(100,true)"); return } }
      if (busy) return
      busy = true
      Thread {
        try {
          val dir = File(cacheDir, "update").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
          val file = File(dir, apkName(url))
          val c = URL(url).openConnection() as HttpURLConnection
          c.connectTimeout = 10000; c.readTimeout = 30000
          if (c.responseCode != 200) throw Exception("Sunucu yanıtı: " + c.responseCode)
          val total = c.contentLengthLong
          var done = 0L; var last = -1
          c.inputStream.use { inp ->
            file.outputStream().use { out ->
              val buf = ByteArray(64 * 1024)
              while (true) {
                val n = inp.read(buf); if (n < 0) break
                out.write(buf, 0, n); done += n
                if (total > 0) { val p = (done * 100 / total).toInt(); if (p != last) { last = p; js("window.renstekUpdateProgress&&renstekUpdateProgress($p)") } }
              }
            }
          }
          if (total > 0 && done != total) throw Exception("İndirme yarım kaldı, tekrar deneyin")
          lastApk = file
          openInstaller(file)
          js("window.renstekUpdateProgress&&renstekUpdateProgress(100,true)")
        } catch (e: Exception) {
          js("window.renstekUpdateError&&renstekUpdateError(" + JSONObject.quote(e.message ?: e.toString()) + ")")
        } finally { busy = false }
      }.start()
    }
  }

  private fun apkName(url: String) = url.substringAfterLast('/').substringBefore('?').ifEmpty { "update.apk" }.replace(Regex("[^A-Za-z0-9._%-]"), "_")
}
