package app.lampan.player

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import java.net.InetAddress
import java.net.ServerSocket
import java.util.concurrent.ConcurrentHashMap
import kotlin.concurrent.thread

/**
 * How a film ended, for Lampa N's page: it asks http://127.0.0.1:47811/r/<token>. Only this TV can reach the address,
 * and only the page that started the film knows its token.
 */
object Report {
    const val PORT = 47811
    private val all = ConcurrentHashMap<String, String>()
    private var kept: SharedPreferences? = null

    /** The last film's report outlives the app: the TV may close it in the middle of a film, or it crashed. */
    fun keep(c: Context) { kept = c.getSharedPreferences("report", Context.MODE_PRIVATE).also { k -> k.getString("t", null)?.let { all[it] = old(k.getString("r", "").orEmpty()) } } }

    /** Marked as read back from the disk: a film that "plays" there plays no more. */
    fun old(json: String) = if (json.startsWith("{") && json.length > 2) "{\"kept\":true," + json.substring(1) else json

    fun set(token: String, json: String) {
        if (token.length < 8) return
        if (all.size > 20) all.clear()
        all[token] = json
        kept?.edit()?.putString("t", token)?.putString("r", json)?.apply()
    }

    fun answer(request: String): String {
        val path = request.split(' ').getOrElse(1) { "" }
        return all[path.substringAfter("/r/", "").substringBefore('?')] ?: """{"state":"none"}"""
    }

    fun start() {
        thread(isDaemon = true, name = "report") {
            while (true) {
                try {
                    ServerSocket(PORT, 8, InetAddress.getByName("127.0.0.1")).use { s ->
                        while (true) s.accept().use { c ->
                            runCatching {
                                c.soTimeout = 2000
                                val r = c.getInputStream().bufferedReader()
                                val first = r.readLine().orEmpty()
                                while (!r.readLine().isNullOrEmpty()) Unit
                                val b = answer(first).toByteArray()
                                c.getOutputStream().apply {
                                    write("HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nContent-Length: ${b.size}\r\nConnection: close\r\n\r\n".toByteArray())
                                    write(b); flush()
                                }
                            }
                        }
                    }
                } catch (e: Exception) { Log.w("LampaNPlayer", "report: ${e.javaClass.simpleName}"); Thread.sleep(3000) }
            }
        }
    }
}
