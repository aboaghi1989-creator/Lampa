package app.lampan.player

import okhttp3.Call
import okhttp3.Callback
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.IOException
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

/**
 * MODS's server sometimes leaves a request hanging while it answers the same one, asked again, at once. So after a few
 * seconds without an answer the request is made once more beside the first; the first answer counts, the others are given up.
 */
class Again(private val http: OkHttpClient, private val on: () -> Boolean = { true }, private val after: Long = 7_000, private val times: Int = 4, private val say: (String) -> Unit = {}) : Call.Factory {
    override fun newCall(request: Request): Call = if (on()) Many(request) else http.newCall(request)

    private inner class Many(private val q: Request) : Call by http.newCall(q) {
        private val calls = ArrayList<Call>()
        private var open = 0; private var over = false; private var stopped = false; private var begun = false
        private var next: ScheduledFuture<*>? = null

        override fun request() = q
        override fun isExecuted() = synchronized(calls) { begun }
        override fun isCanceled() = synchronized(calls) { stopped }
        override fun clone(): Call = Many(q)
        override fun cancel() { val l = synchronized(calls) { stopped = true; next?.cancel(false); calls.toList() }; l.forEach { it.cancel() } }
        override fun execute(): Response {
            val f = CompletableFuture<Response>()
            enqueue(object : Callback {
                override fun onFailure(call: Call, e: IOException) { f.completeExceptionally(e) }
                override fun onResponse(call: Call, response: Response) { f.complete(response) }
            })
            try { return f.get() } catch (e: ExecutionException) { throw e.cause as? IOException ?: IOException(e.cause) }
        }
        override fun enqueue(responseCallback: Callback) { synchronized(calls) { begun = true }; ask(responseCallback) }

        private fun ask(cb: Callback) {
            val c = http.newCall(q); val n: Int
            synchronized(calls) {
                if (over) return
                calls += c; open++; n = calls.size
                if (n < times && !stopped) next = clock.schedule({ ask(cb) }, after, TimeUnit.MILLISECONDS)
            }
            if (isCanceled()) c.cancel()
            c.enqueue(object : Callback {
                override fun onFailure(call: Call, e: IOException) {
                    synchronized(calls) { open--; if (over || (open > 0 && !stopped)) return; over = true; next?.cancel(false) }
                    cb.onFailure(this@Many, e)
                }
                override fun onResponse(call: Call, response: Response) {
                    val rest: List<Call>
                    synchronized(calls) { if (over) { response.close(); return }; over = true; next?.cancel(false); rest = calls.filter { it !== c } }
                    if (n > 1) say("asked $n times, the ${if (n == calls.size) "last" else "earlier"} one was answered")
                    // only the answered one is left for cancel()
                    synchronized(calls) { calls.clear(); calls += c }
                    rest.forEach { it.cancel() }
                    cb.onResponse(this@Many, response)
                }
            })
        }
    }
    private companion object { val clock = Executors.newSingleThreadScheduledExecutor { Thread(it, "again").apply { isDaemon = true } } }
}
