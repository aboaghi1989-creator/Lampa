package app.lampan.player

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.FileProvider
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread

/** Settings → Watching → Lampa N player: downloads the newest player from GitHub and opens Android's install screen. */
class UpdateActivity : Activity() {
    private val h = Handler(Looper.getMainLooper())
    private lateinit var head: TextView
    private lateinit var sub: TextView
    private var ru = false
    private var file: File? = null
    private var asked = false
    private var gone = false

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        ru = intent.getStringExtra("lang") == "ru"
        fun text(sp: Float, c: Int) = TextView(this).apply { setTextColor(c); setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); gravity = Gravity.CENTER }
        head = text(30f, Color.WHITE); sub = text(18f, Color.rgb(170, 170, 170))
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.rgb(20, 20, 20)); setPadding(120, 0, 120, 0)
            addView(head); addView(sub, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })
        })
        show(L("Проверяю обновление…", "Checking for a new version…"), L("Плеер Lampa N ", "Lampa N player ") + "1." + BuildConfig.VERSION_CODE)
        check()
    }

    override fun onDestroy() { gone = true; super.onDestroy() }

    // back from "Allow from this source": go on
    override fun onResume() { super.onResume(); if (asked && file != null && packageManager.canRequestPackageInstalls()) install() }

    private fun L(r: String, e: String) = if (ru) r else e
    private fun show(a: String, b: String) = h.post { if (!gone) { head.text = a; sub.text = b } }

    private fun check() = thread {
        try {
            val http = OkHttpClient.Builder().followRedirects(true).build()
            val j = http.newCall(Request.Builder().url(API).header("Accept", "application/vnd.github+json").build()).execute().use { JSONObject(it.body!!.string()) }
            val n = Upd.number(j.optString("tag_name"))
            val a = (0 until (j.optJSONArray("assets")?.length() ?: 0)).map { j.getJSONArray("assets").getJSONObject(it) }.firstOrNull { it.optString("name") == APK }
            if (!Upd.newer(n, BuildConfig.VERSION_CODE) || a == null) { show(L("У вас самый новый плеер", "You have the newest player"), "1." + BuildConfig.VERSION_CODE); h.postDelayed({ finish() }, 4000); return@thread }
            val total = a.optLong("size"); val f = File(cacheDir, "upd").apply { mkdirs() }.let { File(it, APK) }
            http.newCall(Request.Builder().url(a.getString("browser_download_url")).build()).execute().use { r ->
                if (!r.isSuccessful) throw Exception("HTTP ${r.code}")
                val i = r.body!!.byteStream(); val o = f.outputStream(); val buf = ByteArray(65536); var got = 0L; var last = -1
                while (!gone) { val k = i.read(buf); if (k < 0) break; o.write(buf, 0, k); got += k
                    val pc = if (total > 0) (got * 100 / total).toInt() else -1
                    if (pc != last) { last = pc; show(L("Загружаю плеер 1.$n…", "Downloading player 1.$n…"), if (pc >= 0) "$pc %" else "${got / 1_000_000} MB") } }
                o.close()
            }
            if (gone) return@thread
            file = f; h.post { install() }
        } catch (e: Exception) { show(L("Не получилось обновить", "Couldn't update the player"), L("Нет связи с GitHub. Назад — выйти.", "GitHub didn't answer. Press Back to leave.")) }
    }

    private fun install() {
        val f = file ?: return
        if (!packageManager.canRequestPackageInstalls()) {
            if (asked) { show(L("Установка не разрешена", "Installing isn't allowed"), L("Разрешите установку для Lampa N Player и нажмите кнопку ещё раз.", "Allow installing for Lampa N Player, then press the button again.")); return }
            asked = true
            show(L("Разрешите установку", "Allow installing"), L("Один раз: включите Lampa N Player в списке (или «Разрешить из этого источника»), затем нажмите Назад.", "Once only: turn on Lampa N Player in the list (or “Allow from this source”), then press Back."))
            try { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) } catch (e: Exception) {
                show(L("Разрешите установку", "Allow installing"), L("Настройки → Приложения → Безопасность → Неизвестные источники → Lampa N Player.", "Settings → Apps → Security → Unknown sources → Lampa N Player.")) }
            return
        }
        show(L("Нажмите «Установить»", "Press Install"), L("Плеер обновится, потом снова откройте фильм.", "The player updates; then open your film again."))
        val u = FileProvider.getUriForFile(this, "$packageName.upd", f)
        startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
        h.postDelayed({ finish() }, 1500)
    }

    companion object {
        const val API = "https://api.github.com/repos/aboaghi1989-creator/Lampa/releases/latest"
        const val APK = "lampan-player.apk"
    }
}

/** Versions on GitHub are tagged player-N; this player is 1.N. */
object Upd {
    fun number(tag: String) = tag.substringAfter("player-", "").toIntOrNull() ?: 0
    fun newer(n: Int, mine: Int) = n > mine
}
