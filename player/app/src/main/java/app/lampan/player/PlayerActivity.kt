package app.lampan.player

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.Gravity
import android.view.KeyEvent
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.common.VideoSize
import androidx.media3.common.text.Cue
import androidx.media3.common.text.CueGroup
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.HttpDataSource
import androidx.media3.datasource.okhttp.OkHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.analytics.AnalyticsListener
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.exoplayer.trackselection.ExoTrackSelection
import androidx.media3.exoplayer.trackselection.MappingTrackSelector
import androidx.media3.exoplayer.Renderer
import androidx.media3.exoplayer.video.MediaCodecVideoRenderer
import androidx.media3.exoplayer.video.VideoRendererEventListener
import androidx.media3.common.VideoFrameProcessingException
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy
import androidx.media3.exoplayer.upstream.LoadErrorHandlingPolicy
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.CaptionStyleCompat
import androidx.media3.ui.SubtitleView
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.NextRenderersFactory
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Lampa N's player. The decoder draws straight onto the panel (SurfaceView), so a film keeps its own resolution and HDR;
 * Lampa N's page only chooses the source. The window is see-through until the first picture: the page's starting picture
 * stays up, and when a source fails the player closes unseen and the page goes on to the next one.
 */
@androidx.annotation.OptIn(UnstableApi::class)
class PlayerActivity : Activity() {
    private class Choice(val name: String, val on: Boolean, val go: () -> Unit)

    private lateinit var film: Film
    private lateinit var k: Kit
    private lateinit var ui: Ui
    private lateinit var surface: SurfaceView
    private lateinit var frame: AspectRatioFrameLayout
    private lateinit var captions: SubtitleView
    private val h = Handler(Looper.getMainLooper())
    private val mem by lazy { getSharedPreferences("player", MODE_PRIVATE) }
    private var p: ExoPlayer? = null

    private var url = ""
    private var usedReserve = false
    private var retries = 0
    private var broken = 0; private var step = 0; private var skipTo = 0L     // damaged pieces stepped over in this film
    private var offline = 0L   // since when the internet has been gone in the middle of the film
    /** Is there internet at all? Any answer from Google's check page counts. */
    private fun online(then: (Boolean) -> Unit) = thread(name = "online?") {
        val up = runCatching { http.newCall(Request.Builder().url(PROBE).build()).execute().use { it.code in 200..399 } }.getOrDefault(false)
        h.post { if (!closed) then(up) }
    }
    private var shown = false           // the first picture is on the screen
    private var closed = false
    private var startAt = 0L
    private var opened = 0L
    private var readyMs = 0L
    private var dropped = 0
    private var stalls = ArrayList<Long>()
    private var jumped = 0L
    private var listed = false
    private var lastPos = 0L

    private var mode = ""
    private var row = 1
    private var col = 0
    private var icons = ArrayList<Item>()
    private var chips = ArrayList<Item>()
    private var menu = ArrayList<Item>()
    private var lines = ArrayList<Item>()
    private var cards = ArrayList<Item>()
    private var li = 0
    private var sideFrom = ""
    private var nextShown = false
    private var skipDone = HashSet<Long>()
    private var skipNow: Film.Segment? = null

    private var subLines: List<Subtitles.Line> = emptyList()
    private var subFile = -1
    private var subWanted = -1
    private var cueText = ""
    private var embedded: CueGroup? = null

    private val http by lazy {
        OkHttpClient.Builder().connectTimeout(6, TimeUnit.SECONDS).readTimeout(40, TimeUnit.SECONDS).addInterceptor { c ->
            val t = SystemClock.elapsedRealtime(); val r = c.proceed(c.request())
            // dev mode: which part of the file was asked for and how long the source took (never the link)
            if (!shown && film.dev.isNotEmpty()) Log.i(TAG, "net  ${t - opened} ms: from ${(c.request().header("Range") ?: "0").filter { it.isDigit() || it == '-' }.substringBefore('-').toLongOrNull()?.div(1_000_000) ?: 0} MB of ${(r.header("Content-Range")?.substringAfter('/')?.toLongOrNull() ?: r.body?.contentLength() ?: 0) / 1_000_000}: ${r.code} after ${SystemClock.elapsedRealtime() - t} ms")
            r
        }.build()
    }

    /* ── start and end ── */

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        film = runCatching { Film(intent.getStringExtra("film").orEmpty()) }.getOrNull()?.takeIf { it.url.startsWith("http") }
            ?: run {
                closed = true
                runCatching { JSONObject(intent.getStringExtra("film").orEmpty()).optString("t") }.getOrNull()?.let { Report.set(it, "{\"state\":\"end\",\"end\":\"fail\",\"why\":\"bad link\",\"pos\":0,\"dur\":0}") }
                finish(); return
            }
        film.dev.forEach { Log.i(TAG, "dev  $it") }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC)
        opened = SystemClock.elapsedRealtime()
        cacheDir.listFiles()?.filter { it.name.startsWith("part") }?.forEach { it.delete() }
        startAt = b?.getLong("pos") ?: film.startMs
        again = b != null; lastDur = b?.getLong("dur") ?: 0
        listed = film.inList
        // the TV closed the player and opened it again: the same episode and dub
        b?.let { x ->
            repeat(x.getInt("moves")) { film.following()?.let { f -> film = f; moves++ } }
            x.getString("voice")?.takeIf { it != film.voice }?.let { v -> film.dub(v)?.let { f -> film = f } }
            done = runCatching { JSONArray(x.getString("done")) }.getOrDefault(JSONArray())
        }
        url = film.url
        build()
        open()
        h.postDelayed(tick, 250)
        h.postDelayed(late, wait())
        report("play", "")
    }
    // sources that read the film from far away (MODS's own) need half a minute for the first picture
    private fun wait() = if (film.patience > 0) film.patience * 1000L else if (film.more) 16_000L else 45_000L

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        // the page only asks for the last report (see Report.keep): the film goes on
        if (!closed && i.getStringExtra("film").orEmpty().length < 3) return
        closed = true; release(); finish(); startActivity(i)
    }
    override fun onSaveInstanceState(b: Bundle) { super.onSaveInstanceState(b); b.putLong("pos", position()); b.putLong("dur", duration()); if (::film.isInitialized) { b.putInt("moves", moves); b.putString("voice", film.voice); b.putString("done", done.toString()) } }

    override fun onResume() { super.onResume(); if (!closed && !front) { front = true; report("play", "") } }
    override fun onPause() { super.onPause(); if (!closed) { front = false; report("play", "") } }

    /** Home, another app, the TV off: the decoder and the buffer go, the place stays. */
    override fun onStop() {
        super.onStop()
        if (closed) return
        asleep = true; startAt = position()
        h.removeCallbacks(late); h.removeCallbacks(busy); h.removeCallbacks(stuck); h.removeCallbacks(retry)
        scout?.release(); scout = null
        lastDur = duration()
        p?.let { it.playWhenReady = false; it.stop() }
        report("play", "")
    }
    override fun onStart() {
        super.onStart()
        if (!asleep || closed) return
        asleep = false; jumped = SystemClock.elapsedRealtime()
        // before its first picture the film simply goes on loading; later it waits for the user
        p?.source(url, startAt, !shown)
        if (!shown) h.postDelayed(late, wait()) else if (mode != "info") set("ctl")
    }

    override fun onDestroy() { if (!closed && isFinishing) { closed = true; report("end", "user") }; release(); super.onDestroy() }

    private fun release() { h.removeCallbacksAndMessages(null); scout?.release(); scout = null; p?.let { lastPos = it.currentPosition; it.release() }; p = null; dropAhead() }
    private var front = true; private var asleep = false; private var again = false; private var lastDur = 0L
    private fun position() = p?.let { if (shown && !asleep) it.currentPosition else startAt } ?: lastPos
    private fun duration() = p?.duration?.takeIf { it != C.TIME_UNSET && it > 0 }?.also { lastDur = it } ?: lastDur

    private fun report(state: String, end: String, why: String = "", extra: String = "") {
        val v = p?.videoFormat; val a = p?.audioFormat
        Report.set(film.token, JSONObject().put("state", state).put("end", end).put("why", why).put("extra", extra)
            .put("pos", position() / 1000.0).put("dur", duration() / 1000.0).put("shown", shown).put("again", again).put("front", front).put("ms", readyMs).put("inList", listed)
            .put("moved", moves > 0).put("s", film.season).put("e", film.episode).put("done", done).put("voice", film.voice).put("fit", fit).put("v", BuildConfig.VERSION_CODE)
            .put("height", v?.let { maxOf(it.height, (it.width / 1.778f).roundToInt()) } ?: 0)
            .put("fmt", listOfNotNull(v?.let { "${it.width}x${it.height} ${short(it)}${if (hdr(it)) " HDR" else ""}" }, a?.let { short(it) + " " + it.channelCount }).joinToString(" · "))
            .put("frames", p?.videoDecoderCounters?.let { it.ensureUpdated(); it.renderedOutputBufferCount } ?: 0).put("lost", lost()).toString())
    }

    private fun leave(end: String, why: String = "", extra: String = "") {
        if (closed) return
        // another dub that doesn't play: back to the one before
        before?.takeIf { end == "fail" && !asleep }?.let { Log.i(TAG, "this dub fails ($why): back to the one before"); before = null; play(it, position(), it.url); makeChips(); if (mode == "ctl") paint(); return }
        closed = true
        report("end", end, why, extra)
        Log.i(TAG, "end: $end $why at ${position() / 1000} s, ${lost()} pictures lost")
        // sound, decoder and buffer go now; the last picture stays until the page behind has drawn itself again
        h.removeCallbacksAndMessages(null)
        lastPos = position(); scout?.release(); scout = null
        p?.pause(); p?.stop(); dropAhead()
        val wait = !behind
        page(true)
        if (wait) h.postDelayed(::out, 500) else out()
    }
    private fun out() { finish(); @Suppress("DEPRECATION") overridePendingTransition(0, 0) }

    /** The page behind: asleep while the film plays, drawing again (under the black) when the user may go back to it. */
    private var behind = true
    private fun page(on: Boolean) { if (Build.VERSION.SDK_INT >= 30 && behind != on) { behind = on; runCatching { setTranslucent(on) } } }

    /* ── another dub, the next episode: the source's links are here already, so the player stays ── */

    private var moves = 0
    private var done = JSONArray()      // the episodes left behind: where they were stopped
    private var before: Film? = null    // the dub before, until the new one shows its picture
    private var picked = ""             // a quality chosen by hand stays

    private fun play(f: Film, at: Long, u: String = "") {
        film = f
        url = u.ifEmpty { f.qualities.firstOrNull { picked.isNotEmpty() && it.name == picked }?.url ?: f.url }
        usedReserve = url != f.url; retries = 0; broken = 0; step = 0; skipTo = 0; offline = 0; recalled = false; stalls.clear(); jumped = SystemClock.elapsedRealtime(); rough = 0
        listOf(busy, stuck, retry, look, rest).forEach(h::removeCallbacks)
        scout?.release(); scout = null; pics.clear()
        headers()
        subOff()
        p?.let {
            it.trackSelectionParameters = it.trackSelectionParameters.buildUpon().clearOverrides().setPreferredAudioLanguages(*f.languages.toTypedArray()).build()
            it.source(url, at, true)
        }
    }

    /** Too big for the size in Settings: a smaller version of the same film, else the next source. */
    private var fitting = false
    private var fit = ""
    private fun smaller(size: Long) {
        fitting = true
        val from = film; val list = film.versions().take(8)
        Log.i(TAG, "size: ${size / 1000} GB, allowed ${film.max / 1000} GB, ${list.size} other versions")
        if (list.isEmpty()) { leave("fail", "too big"); return }
        // the server is free for the questions
        p?.stop(); dropAhead()
        h.removeCallbacks(late)
        val all = ArrayList<Fit.Version>(); var open = list.size; var over = false; var calls = emptyList<okhttp3.Call>()
        val end = Runnable {
            if (over || closed || film !== from) return@Runnable
            over = true; calls.forEach { it.cancel() }
            val b = Fit.best(from.voice, from.max, all)
            Log.i(TAG, "size: " + all.joinToString { "${it.film.voice} ${it.size / 1000} GB" } + " → " + (b?.film?.voice ?: "none is small enough"))
            if (b == null) leave("fail", "too big") else { fit = b.film.voice; opened = SystemClock.elapsedRealtime(); play(b.film, startAt); h.postDelayed(late, wait()) }
        }
        calls = Fit.ask(Again(http), list, ::sent) { f, mb -> h.post { if (mb > 0) all += Fit.Version(f, mb); if (--open == 0) end.run() else if (mb in 1..from.max) h.postDelayed(end, 4_000) } }
        h.postDelayed(end, 18_000)
    }

    private fun dub(name: String) {
        val f = film.dub(name)
        if (f == null) { leave("voice", extra = name); return }
        val at = position(); val was = film.dub(film.voice) ?: film
        Log.i(TAG, "another dub")
        play(f, at); before = was
        h.postDelayed(stuck, 25_000)
    }

    private fun next() {
        val f = film.following()
        if (f == null) { leave("next"); return }
        done.put(JSONObject().put("s", film.season).put("e", film.episode).put("pos", position() / 1000.0).put("dur", duration() / 1000.0))
        Log.i(TAG, "next episode from the source's list")
        before = null; moves++; noThen = false; fitting = false
        set(""); h.removeCallbacks(ageOff); h.removeCallbacks(late)
        (ui.parent as FrameLayout).let { r -> r.removeView(ui); ui = Ui(this, k, f); r.addView(ui, FrameLayout.LayoutParams(Kit.M, Kit.M)) }
        // black until its first picture
        ui.setBackgroundColor(Color.BLACK); ui.screen(""); ui.ring.show(true)
        shown = false; startAt = f.startMs; lastDur = 0; again = false; nextShown = false; skipDone.clear(); opened = SystemClock.elapsedRealtime(); dropped = 0
        play(f, startAt)
        h.postDelayed(late, wait())
        report("play", "")
    }

    private val late = Runnable { if (!shown) leave("fail", "slow") }

    /* ── the engine ── */

    private fun build() {
        val w = resources.displayMetrics.widthPixels
        k = Kit(this, w / 1280f)
        val root = FrameLayout(this)
        frame = AspectRatioFrameLayout(this)
        surface = SurfaceView(this)
        frame.addView(surface, FrameLayout.LayoutParams(Kit.M, Kit.M))
        root.addView(frame, FrameLayout.LayoutParams(Kit.M, Kit.M, Gravity.CENTER))
        // before the first picture nothing of the video layer may cover the page
        frame.visibility = View.VISIBLE; surface.alpha = 1f
        captions = SubtitleView(this)
        root.addView(captions, FrameLayout.LayoutParams(Kit.M, Kit.M))
        subStyle()
        ui = Ui(this, k, film)
        root.addView(ui, FrameLayout.LayoutParams(Kit.M, Kit.M))
        ui.visibility = View.INVISIBLE
        setContentView(root)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
    }

    private val web by lazy { OkHttpDataSource.Factory(Again(http, { big(film, url) }) { Log.i(TAG, "net  $it") }) }
    private fun headers() {
        val ua = film.headers.entries.firstOrNull { it.key.equals("User-Agent", true) }?.value
        web.setUserAgent(ua ?: UA)
            .setDefaultRequestProperties(film.headers.filterKeys { !it.equals("User-Agent", true) && !it.equals("Range", true) && !it.equals("Host", true) })
    }

    // a refused or dead connection is asked again only once the film runs
    private val policy = object : DefaultLoadErrorHandlingPolicy() {
        override fun getRetryDelayMsFor(i: LoadErrorHandlingPolicy.LoadErrorInfo): Long {
            val e = i.exception
            return if (!shown && film.more && (e is HttpDataSource.InvalidResponseCodeException || generateSequence<Throwable>(e) { it.cause }.any { it is java.net.ConnectException || it is java.net.SocketTimeoutException })) C.TIME_UNSET else super.getRetryDelayMsFor(i)
        }
    }

    private fun open() {
        headers()
        val files = DefaultDataSource.Factory(this, web); net = files
        val load = DefaultLoadControl.Builder().setBufferDurationsMs(40_000, 120_000, 1_500, 4_000).setTargetBufferBytes(BUFFER).setPrioritizeTimeOverSizeThresholds(false).build()
        // the TV's own decoders first (they draw on the panel); ours for sound the TV doesn't know
        val renderers = object : NextRenderersFactory(this@PlayerActivity) {
            override fun getCodecAdapterFactory() = Hdr(super.getCodecAdapterFactory(), { film.brighter }) { Log.i(TAG, it) }
            // the TV's own video renderer: the one Picture Enhance can work with
            override fun buildVideoRenderers(c: android.content.Context, mode: Int, sel: androidx.media3.exoplayer.mediacodec.MediaCodecSelector, fallback: Boolean, h: android.os.Handler, l: VideoRendererEventListener, join: Long, out: ArrayList<Renderer>) {
                super.buildVideoRenderers(c, mode, sel, fallback, h, l, join, out)
                // video renderers come first in the player's list, so the index here is the player's renderer index
                vIdx = out.indexOfFirst { it is MediaCodecVideoRenderer }; vRen = out.getOrNull(vIdx) as? MediaCodecVideoRenderer
            }
        }.setEnableDecoderFallback(true).setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON)
        enhOn = false; enhWhy = "not decided"
        val select = object : DefaultTrackSelector(this) {
            // runs on the player's own thread once the film's pictures are known and before the video renderer starts:
            // the only moment Media3 lets video effects be set up
            override fun selectVideoTrack(info: MappingTrackSelector.MappedTrackInfo, supports: Array<Array<IntArray>>, mixed: IntArray, params: Parameters, audio: String?): android.util.Pair<ExoTrackSelection.Definition, Int>? =
                super.selectVideoTrack(info, supports, mixed, params, audio).also { r -> enhDecide(r?.first?.let { d -> d.tracks.map { d.group.getFormat(it) }.maxByOrNull { it.height } }, r?.second ?: -1) }
        }.apply {
            setParameters(buildUponParameters()
                // always the film's best picture: never fitted to the 1080p menus, never lowered by itself
                .clearViewportSizeConstraints().clearVideoSizeConstraints().setForceHighestSupportedBitrate(true)
                .setExceedRendererCapabilitiesIfNecessary(true)
                .setPreferredAudioLanguages(*film.languages.toTypedArray())
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true))
        }
        p = ExoPlayer.Builder(this, renderers).setMediaSourceFactory(DefaultMediaSourceFactory(AheadSource.Factory(files) { u -> now?.takeIf { it.url == u } }).setLoadErrorHandlingPolicy(policy))
            .setLoadControl(load).setTrackSelector(select).setWakeMode(C.WAKE_MODE_NETWORK)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .build().apply {
                addListener(events); addAnalyticsListener(counts)
                setVideoSurfaceView(surface)
                source(url, startAt, true)
            }
    }

    /* ── the parts every start needs, fetched together and ahead (Ahead.kt) ── */

    @Volatile private var now: Ahead? = null
    private var then: Ahead? = null     // the next episode's
    private var noThen = false
    private fun big(f: Film, u: String) = f.patience > 0 && u.lowercase().let { ".m3u8" !in it && ".mpd" !in it }
    private fun sent(f: Film) = f.headers.filterKeys { !it.equals("Range", true) && !it.equals("Host", true) }.let { if (it.keys.any { k -> k.equals("User-Agent", true) }) it else it + ("User-Agent" to UA) }
    private fun ahead() {
        val pl = p ?: return
        if (then != null) { if (!told && then!!.ready()) { told = true; Log.i(TAG, "ahead: the next episode's beginning is here, buffer ${pl.totalBufferedDuration / 1000} s") }; return }
        if (noThen || !film.ready || film.patience <= 0 || !pl.isPlaying || SystemClock.elapsedRealtime() - maxOf(opened + readyMs, jumped) < 15_000 || (pl.isLoading && pl.totalBufferedDuration < 20_000)) return
        val f = film.following() ?: return
        if (!big(f, f.url)) { noThen = true; return }
        told = false; then = Ahead(cacheDir, http, f.url, sent(f), START) { Log.i(TAG, "ahead (next): $it") }
        Log.i(TAG, "ahead: fetching the next episode's beginning, buffer ${pl.totalBufferedDuration / 1000} s")
    }
    private var told = false
    private fun dropAhead() { now?.close(); now = null; then?.close(); then = null }

    private fun item(u: String): MediaItem {
        val low = u.lowercase()
        return MediaItem.Builder().setUri(u).setMimeType(when { ".m3u8" in low -> MimeTypes.APPLICATION_M3U8; ".mpd" in low -> MimeTypes.APPLICATION_MPD; else -> null }).build()
    }

    private fun ExoPlayer.source(u: String, at: Long, play: Boolean) {
        val old = now
        if (old?.url != u) now = then?.takeIf { it.url == u }?.also { then = null; Log.i(TAG, "ahead: its beginning is here already (${it.head.have / 1_000_000} MB, index ${if (it.tail.done) "too" else "on the way"})") }
            ?: if (big(film, u)) Ahead(cacheDir, http, u, sent(film), if (at < 10_000) START else 2_000_000) { Log.i(TAG, "ahead: $it") } else null
        setMediaItem(item(u), at)
        playWhenReady = play
        prepare()
        if (old !== now) old?.close()
    }

    private val events = object : Player.Listener {
        override fun onVideoSizeChanged(s: VideoSize) { if (s.height > 0) frame.setAspectRatio(s.width * s.pixelWidthHeightRatio / s.height) }

        override fun onRenderedFirstFrame() {
            if (before != null) { before = null; h.removeCallbacks(stuck); Log.i(TAG, "the other dub's picture after ${SystemClock.elapsedRealtime() - jumped} ms") }
            if (shown || closed) return
            if (film.min > 0 && (p?.videoFormat?.let { lines(it) } ?: 9999) < film.min) leave("fail", "lower") else first()
        }

        override fun onPlaybackStateChanged(state: Int) {
            val pl = p ?: return
            h.removeCallbacks(busy)
            when (state) {
                Player.STATE_BUFFERING -> h.postDelayed(busy, 450)
                Player.STATE_READY -> {
                    ui.ring.show(false); h.removeCallbacks(stuck); if (shown) { retries = 0; offline = 0 }
                    val d = duration()
                    if (!shown && d in 1..150_000 && !film.short) { leave("fail", "no film"); return }
                    // sound only, or a picture this TV can't decode
                    if (!shown && pl.currentTracks.groups.none { it.type == C.TRACK_TYPE_VIDEO && it.isSelected }) { leave("fail", "no picture"); return }
                }
                Player.STATE_ENDED -> if (!asleep && shown) { if (film.next) next() else leave("ended") }
                else -> Unit
            }
        }

        override fun onIsPlayingChanged(on: Boolean) { pp() }

        override fun onTracksChanged(t: Tracks) {
            val audio = t.groups.filter { it.type == C.TRACK_TYPE_AUDIO }
            if (audio.isNotEmpty() && audio.none { it.isSupported(true) } && (film.more || before != null)) { leave("fail", "no sound"); return }
            recall(); makeChips()
        }

        override fun onCues(g: CueGroup) { embedded = g; if (subFile < 0) captions.setCues(g.cues.map(::plain)) }

        override fun onPlayerError(e: PlaybackException) {
            val pl = p ?: return
            if (closed) return
            Log.w(TAG, "error ${e.errorCodeName} (${e.cause?.javaClass?.simpleName})" + (now?.let { " · ahead ${it.about()}" } ?: ""))
            // with the effect on, anything but the network going wrong may be the effect: the film goes on without it
            if (enhOn && (e.errorCode !in 2000..2999 || generateSequence<Throwable>(e) { it.cause }.any { it is VideoFrameProcessingException })) {
                enhLevel = Enhance.OFF; mem.edit().putInt("enhance", Enhance.OFF).apply()
                Log.w(TAG, "enhance: the TV's graphics refused it, switched off: ${e.cause}")
                rebuild("effect failed"); return
            }
            val at = position()
            if (!usedReserve && film.reserve.startsWith("http") && film.reserve != url) { usedReserve = true; url = film.reserve; pl.source(url, at, pl.playWhenReady); return }
            // one damaged piece of the file (seen: Blender's own test film at 10:24) must not end the film: step over it
            // (also before the first picture when it started partway in: a file that is junk from its start still fails at once)
            val fresh = at > skipTo + 30_000   // a new damaged place, not the one just stepped over
            if ((shown || at > 5_000) && e.errorCode == PlaybackException.ERROR_CODE_PARSING_CONTAINER_MALFORMED && broken < 12 && (fresh || step < 4)) {
                broken++; step = if (fresh) 1 else step + 1; val d = duration()
                if (d > 0 && d - at < 20_000) { Log.w(TAG, "damaged piece ${(d - at) / 1000} s before the end: taken as the end"); if (film.next) next() else leave("ended"); return }
                // the damage may lie further on than the picture on screen (the file is read ahead): 3, 6, 12, 24 s past the last try
                skipTo = (if (fresh) at else maxOf(at, skipTo)) + 3_000L * (1 shl (step - 1))
                Log.w(TAG, "damaged piece after ${at / 1000} s: going on from ${skipTo / 1000} s"); pl.source(url, skipTo, pl.playWhenReady); return
            }
            // the line dropped in the middle of the film: wait for it; a source that never started: the next one
            val net = e.errorCode in 2000..2999
            // a server that is down or refuses says so at once: no use asking it again before the first picture
            val no = !shown && film.more && (e.errorCode == PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED || e.errorCode == PlaybackException.ERROR_CODE_IO_BAD_HTTP_STATUS)
            if (net && !no && retries < (if (shown) 6 else 1)) { retries++; if (mode != "info") ui.ring.show(true); h.removeCallbacks(retry); h.postDelayed(retry, if (shown) 2000L * retries else 800); return }
            // still nothing in the middle of the film: if the internet itself is gone (router restarting), wait for it up to 10 minutes;
            // if the internet works, the source is the trouble and the next one goes on
            if (net && shown) { online { up ->
                if (up) { offline = 0; leave("fail", e.errorCodeName.removePrefix("ERROR_CODE_").lowercase()) }
                else if (offline > 0 && SystemClock.elapsedRealtime() - offline > 600_000) leave("fail", "no internet")
                else { if (offline == 0L) offline = SystemClock.elapsedRealtime(); Log.w(TAG, "no internet: waiting for it"); if (mode != "info") ui.ring.show(true); h.removeCallbacks(retry); h.postDelayed(retry, 10_000) }
            }; return }
            leave("fail", e.errorCodeName.removePrefix("ERROR_CODE_").lowercase())
        }
    }

    /* ── Picture Enhance (Enhance.kt): an SDR film up to Full HD on the TV's decoder, never 4K, HDR, Dolby Vision or DRM ── */

    @Volatile private var vRen: MediaCodecVideoRenderer? = null
    @Volatile private var vIdx = -1
    @Volatile private var enhOn = false            // this player's pictures go through the effect
    @Volatile private var enhWhy = "not decided"   // "" = this film can be enhanced
    @Volatile private var enhLevel = -1
    private fun enhance(): Int { if (enhLevel < 0) enhLevel = mem.getInt("enhance", Enhance.OFF); return enhLevel }
    @Volatile private var enhCap = Enhance.HIGH   // lowered by the guard when this TV can't keep up
    @Volatile private var enhClass = ""            // e.g. "1080p60": what the guard learnt is kept per size and speed
    private fun enhNow() = minOf(enhance(), enhCap)
    private val enhEffect by lazy { Enhance.Effect { if (enhWhy.isEmpty()) enhNow() else Enhance.OFF } }
    /** Performance safety: pictures lost while the effect works (over 5% in two 2-second looks running) → one step down. */
    private var gSeen = 0; private var gGone = 0; private var gBad = 0; private var gFrom = 0L
    private val guard = object : Runnable {
        override fun run() {
            if (closed) return
            val pl = p; val c = pl?.videoDecoderCounters
            if (enhOn && c != null && pl.isPlaying && !asleep) {
                c.ensureUpdated()
                val shownD = c.renderedOutputBufferCount - gSeen; val lostD = c.droppedBufferCount - gGone
                gSeen = c.renderedOutputBufferCount; gGone = c.droppedBufferCount
                val l = enhNow()
                if (shownD >= 0 && lostD >= 0 && SystemClock.elapsedRealtime() > gFrom && l > Enhance.OFF && lostD > 2 && lostD * 20 > shownD + lostD) {
                    if (++gBad >= 2) {
                        enhCap = l - 1; gBad = 0; mem.edit().putInt("enhcap $enhClass", enhCap).apply(); gFrom = SystemClock.elapsedRealtime() + 4000
                        Log.i(TAG, "enhance: this TV can't keep up ($lostD of ${shownD + lostD} pictures lost), ${Enhance.name(enhCap, false)} for this film")
                        if (mode == "ctl" || mode == "") makeChips()
                    }
                } else gBad = 0
            }
            h.postDelayed(this, 2000)
        }
    }
    private fun enhDecide(f: Format?, renderer: Int) {
        val ren = vRen ?: return
        val why = if (f == null) "no picture" else Enhance.refuse(f.sampleMimeType, f.codecs, f.width, f.height, f.colorInfo?.colorTransfer ?: -1, f.drmInitData != null, renderer == vIdx)
        if ((why ?: "") == enhWhy) return    // the same answer again (tracks chosen anew): nothing to do
        enhWhy = why ?: ""
        if (why != null) {
            Log.i(TAG, "enhance: not used ($why)")
            // a picture that must not go through the effect after one that did (another episode): a fresh player
            if (enhOn) h.post { if (!closed) rebuild("$why after an enhanced picture") }
        } else if (enhance() > Enhance.OFF && !enhOn) {
            enhClass = Enhance.kind(f!!.width, f.height, f.frameRate); enhCap = mem.getInt("enhcap $enhClass", Enhance.HIGH)
            if (enhCap == Enhance.OFF) { enhWhy = "this TV was too slow for $enhClass"; Log.i(TAG, "enhance: not used ($enhWhy)"); h.post { if (!closed && shown && (mode == "ctl" || mode == "")) makeChips() }; return }
            ren.setVideoEffects(listOf(enhEffect)); enhOn = true
            h.post { gFrom = SystemClock.elapsedRealtime() + 5000; gBad = 0; gSeen = 0; gGone = 0; h.removeCallbacks(guard); h.postDelayed(guard, 2000) }
            Log.i(TAG, "enhance: on (${Enhance.name(enhance(), false)}) for ${f!!.width}x${f.height}")
        } else Log.i(TAG, "enhance: can be used, ${Enhance.name(enhance(), false)}")
        h.post { if (!closed && shown && (mode == "ctl" || mode == "")) makeChips() }
    }
    /** The Picture Enhance button: Off → Low → High → Off, kept for every film. */
    private fun enhNext() {
        val l = (enhance() + 1) % 3; enhLevel = l; mem.edit().putInt("enhance", l).apply()
        // choosing again means trying again: what the guard learnt for this kind of picture is forgotten
        enhCap = Enhance.HIGH; gBad = 0; gFrom = SystemClock.elapsedRealtime() + 5000
        if (enhClass.isNotEmpty()) mem.edit().remove("enhcap $enhClass").apply()
        if (enhWhy.startsWith("this TV was too slow")) enhWhy = ""
        Log.i(TAG, "enhance: ${Enhance.name(l, false)} chosen")
        // the effects path is set up when the video starts, so turning it on mid-film starts the video again here
        if (l > Enhance.OFF && !enhOn && enhWhy.isEmpty()) rebuild("turned on")
    }
    /** A new player at the same place (the old one's video renderer can't take effects any more). */
    private fun rebuild(why: String) {
        val pl = p ?: return
        Log.i(TAG, "enhance: player made again ($why)")
        startAt = position(); val go = pl.playWhenReady
        pl.release(); p = null
        open(); p?.playWhenReady = go
    }

    private val retry = Runnable { if (!asleep && !closed) p?.let { it.source(url, position(), it.playWhenReady) } }
    // the decoder's own count; a new one starts after Home or another quality
    // Dev mode's honest line: the decoders really in use ("" for sound = sent on to the TV as it is)
    private var vDec = ""; private var aDec = ""
    private fun tvDv() = runCatching { @Suppress("DEPRECATION") (display?.hdrCapabilities?.supportedHdrTypes ?: intArrayOf()).contains(android.view.Display.HdrCapabilities.HDR_TYPE_DOLBY_VISION) }.getOrDefault(false)
    private fun honest(): String {
        val pl = p ?: return ""; val v = pl.videoFormat; val s = pl.audioFormat
        val hz = runCatching { display?.refreshRate ?: 0f }.getOrDefault(0f)
        val shownFrames = pl.videoDecoderCounters?.let { it.ensureUpdated(); it.renderedOutputBufferCount } ?: 0
        return listOfNotNull(
            v?.let { Honest.picture(it.sampleMimeType, it.codecs, it.colorInfo?.colorTransfer ?: -1, vDec, tvDv(), film.ru) + (if (vDec.isNotEmpty()) " · " + vDec.removePrefix("c2.").removePrefix("OMX.") else "") },
            if (hz > 0) film.tr("экран ", "screen ") + "%.2f Hz".format(hz).replace(".00 ", " ").replace(",", ".") else null,
            s?.let { Honest.sound(short(it), it.channelCount, aDec, film.ru) },
            if (enhOn) film.tr("улучшение ", "enhance ") + Enhance.name(enhNow(), film.ru) + (if (enhNow() < enhance()) film.tr(" (ТВ не успевает)", " (TV too slow for more)") else "") else if (enhWhy.isNotEmpty() && enhance() > 0) film.tr("улучшение не для: ", "enhance not for: ") + enhWhy else null,
            film.tr("кадров показано ", "pictures shown ") + shownFrames + film.tr(", потеряно ", ", lost ") + lost()
        ).joinToString(" · ")
    }

    private fun lost(): Int { val c = p?.videoDecoderCounters ?: return dropped; c.ensureUpdated(); return maxOf(dropped, c.droppedBufferCount) }

    private val counts = object : AnalyticsListener {
        override fun onDroppedVideoFrames(t: AnalyticsListener.EventTime, n: Int, ms: Long) { if (shown) dropped += n }
        override fun onVideoDecoderInitialized(t: AnalyticsListener.EventTime, name: String, at: Long, ms: Long) { vDec = name; Log.i(TAG, "video decoder $name") }
        override fun onAudioDecoderInitialized(t: AnalyticsListener.EventTime, name: String, at: Long, ms: Long) { aDec = name; Log.i(TAG, "audio decoder $name") }
        override fun onAudioDecoderReleased(t: AnalyticsListener.EventTime, name: String) { if (aDec == name) aDec = "" }
    }

    /** The first picture: the window stops being see-through and the film is there. */
    private fun first() {
        shown = true; retries = 0
        h.removeCallbacks(late)
        readyMs = SystemClock.elapsedRealtime() - opened
        window.decorView.setBackgroundColor(Color.BLACK)
        page(false)
        ui.background = null; ui.ring.show(false)
        ui.visibility = View.VISIBLE
        makeIcons(); makeChips()
        p?.videoFormat?.let { Log.i(TAG, "first picture after $readyMs ms: ${it.width}x${it.height} ${it.sampleMimeType} ${if (hdr(it)) "HDR" else "SDR"} ${it.frameRate} fps") }
        h.postDelayed({ if (!closed) Log.i(TAG, "honest: " + honest()) }, 3000)
        report("play", "")
        h.postDelayed({ ageNote() }, 1000)
        if (film.dev.isNotEmpty()) { devUntil = SystemClock.elapsedRealtime() + 15_000; devCard() }
    }

    /** Dev mode: which source this is and how it got here; for 15 s, then whenever the controls are open. */
    private var devUntil = 0L
    private fun devCard() {
        if (film.dev.isEmpty()) return
        val on = mode == "ctl" || mode == "info" || (mode == "" && SystemClock.elapsedRealtime() < devUntil)
        val a = if (on) 1f else 0f
        if (ui.dev.alpha != a) ui.dev.alpha = a
        if (!on) return
        val pl = p ?: return; val v = pl.videoFormat
        val t = listOfNotNull(film.voice.ifEmpty { null }, v?.let { "${it.width}x${it.height} ${short(it)}" + (if (it.frameRate > 0) " ${"%.0f".format(it.frameRate)} fps" else "") + (if (it.bitrate > 0) " ${it.bitrate / 1_000_000} Mbit/s" else "") },
            now?.head?.total?.takeIf { it > 0 }?.let { "%.1f GB".format(it / 1e9) }, film.tr("старт ", "started in ") + "%.1f s".format(readyMs / 1000f), film.tr("запас ", "buffer ") + "${(pl.totalBufferedDuration / 1000)} s").joinToString(" · ") + "\n" + honest()
        if (ui.devLive.text.toString() != t) ui.devLive.text = t
    }

    private fun ageNote() { if (film.age.isEmpty() || mode != "" || closed) return; ui.showAge(true); h.postDelayed(ageOff, 5000) }
    private val ageOff = Runnable { ui.showAge(false) }

    // loading in the middle of the film
    private val busy = Runnable {
        if (!shown || closed) return@Runnable
        ui.ring.show(mode == "" || mode == "ctl")
        val now = SystemClock.elapsedRealtime()
        if (p?.playWhenReady != true) return@Runnable
        // after a skip loading is normal, but not for ever
        if (now - jumped < 8000) { if (film.more) h.postDelayed(stuck, 22_000); return@Runnable }
        stalls.removeAll { now - it > 120_000 }; stalls += now
        // the film itself comes first
        then?.takeIf { !it.ready() }?.let { it.close(); then = null; noThen = true; Log.i(TAG, "ahead: given up, the film has to load") }
        if (film.more) { if (stalls.size >= 3) leave("fail", "stops") else h.postDelayed(stuck, 14_000) }
    }
    private val stuck = Runnable { if (p?.playbackState == Player.STATE_BUFFERING && p?.playWhenReady == true && (film.more || before != null)) leave("fail", "stuck") }

    private val tick = object : Runnable {
        var n = 0
        override fun run() {
            h.postDelayed(this, 200)
            val pl = p ?: return
            if (!shown && !closed && !asleep && film.max > 0 && !fitting) now?.head?.total?.let { if (it / 1_000_000 > film.max) { smaller(it / 1_000_000); return } }
            // asked four times and not even the file's beginning came: it won't
            if (!shown && !closed && !asleep && film.more && now?.let { it.head.total < 0 && SystemClock.elapsedRealtime() - opened > 22_000 } == true) { leave("fail", "no answer"); return }
            if (!shown || closed) return
            val at = pl.currentPosition; val d = duration()
            if (mode == "ctl") times(at, d)
            if (n % 5 == 0) devCard()
            if (subFile >= 0) { val t = Subtitles.at(subLines, at); if (t != cueText) { cueText = t; captions.setCues(if (t.isEmpty()) emptyList() else listOf(Cue.Builder().setText(t).build())) } }
            if (n % 25 == 12) ahead()
            if (++n % 25 == 0) { report("play", ""); if (jerky()) { leave("fail", "jerky"); return } }
            if (!pl.isPlaying) return
            film.ads.firstOrNull { at >= it.start && at < it.end - 700 && skipDone.add(it.start) }?.let { jump(it.end); return }
            if (d <= 0) return
            // the closing titles, where the source says they begin, else the last seconds
            val end = film.skips.firstOrNull { it.start > d * .8 }?.start ?: (d - 25_000)
            if (film.next && !nextShown && mode == "" && d > 300_000 && at >= end && d - at > 4_000) { nextCard(); return }
            val s = film.skips.firstOrNull { it.start <= d * .8 && at >= it.start && at < it.end - 3_000 }
            if (s != null && mode == "" && skipDone.add(s.start)) skipCard(s)
            else if (mode == "card" && skipNow != null && (s == null)) set("")
        }
    }

    // this TV can't keep up with the file (a fifth of the pictures lost for fifteen seconds): the next source
    private var seen = 0; private var gone = 0; private var rough = 0
    private fun jerky(): Boolean {
        val c = p?.videoDecoderCounters ?: return false
        c.ensureUpdated()
        val a = c.renderedOutputBufferCount - seen; val b = c.droppedBufferCount - gone
        seen = c.renderedOutputBufferCount; gone = c.droppedBufferCount
        rough = if (p?.isPlaying == true && SystemClock.elapsedRealtime() - jumped > 8000 && a >= 0 && b > 10 && b * 4 > a) rough + 1 else 0
        return film.more && rough >= 3
    }

    private fun jump(to: Long) { jumped = SystemClock.elapsedRealtime(); p?.seekTo(to.coerceAtLeast(0)) }

    /* ── pictures for the skipping strip (Scout) ── */

    private val pics = object : LinkedHashMap<Int, Bitmap>(64, .75f, true) { override fun removeEldestEntry(e: MutableMap.MutableEntry<Int, Bitmap>?) = size > 160 }
    private var scout: Scout? = null
    private var net: DefaultDataSource.Factory? = null
    private val look = Runnable {
        val f = net
        if (mode != "seek" || f == null || (film.qualities.size < 2 && big(film, url))) return@Runnable
        val s = scout ?: Scout(this, f, item(film.qualities.lastOrNull()?.url ?: url)) { i, b -> pics[i] = b; (boxes[i]?.findViewWithTag<View>("img") as? ImageView)?.setImageBitmap(b) }.also { scout = it }
        val last = ((duration() - 3000) / 10_000).toInt(); val d = if (sk >= sk0) 1 else -1
        s.want(listOf(sk, sk + d, sk - d, sk + 2 * d, sk - 2 * d, sk + 3 * d).filter { it in 0..last && pics[it] == null })
    }
    private val rest = Runnable { scout?.release(); scout = null }

    /* ── the remote ── */

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        val c = e.keyCode
        if (c == KeyEvent.KEYCODE_VOLUME_UP || c == KeyEvent.KEYCODE_VOLUME_DOWN || c == KeyEvent.KEYCODE_VOLUME_MUTE) return super.dispatchKeyEvent(e)
        val key = when (c) {
            KeyEvent.KEYCODE_DPAD_UP -> "up"; KeyEvent.KEYCODE_DPAD_DOWN -> "down"; KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> "left"
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> "right"
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER -> "enter"
            KeyEvent.KEYCODE_BACK, KeyEvent.KEYCODE_ESCAPE -> "back"
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_SPACE -> "pp"
            KeyEvent.KEYCODE_MEDIA_PLAY -> if (p?.playWhenReady == true) "" else "pp"
            KeyEvent.KEYCODE_MEDIA_PAUSE -> if (p?.playWhenReady == true) "pp" else ""
            KeyEvent.KEYCODE_MEDIA_STOP -> "stop"
            KeyEvent.KEYCODE_MEDIA_NEXT -> if (film.next) "next" else ""
            else -> return super.dispatchKeyEvent(e)
        }
        if (closed || key.isEmpty()) return true
        // Back acts when it is let go, so its second half never reaches the page
        if (key == "back") { if (e.action == KeyEvent.ACTION_UP && !e.isCanceled) key("back"); return true }
        if (e.action == KeyEvent.ACTION_DOWN && (e.repeatCount == 0 || key in MOVES)) key(key)
        return true
    }

    private fun key(q: String) {
        if (!shown) { if (q == "back" || q == "stop") leave("user"); return }
        h.removeCallbacks(ageOff); ui.showAge(false)
        when (q) {
            "stop" -> leave("user")
            "next" -> next()
            "pp" -> if (p?.playWhenReady == true) { p?.pause(); set("ctl") } else { p?.play(); set("") }
            else -> when (mode) { "ctl" -> ctl(q); "seek" -> seekKey(q); "side" -> sideKey(q); "style" -> styleKey(q); "info" -> infoKey(q); "card" -> cardKey(q); else -> filmKey(q) }
        }
    }

    private fun set(m: String) {
        val was = mode
        mode = m
        if (was == "seek" && m != "seek") { h.removeCallbacks(look); h.postDelayed(rest, 15_000) }
        if (m != "card") { skipNow = null; h.removeCallbacks(count) }
        ui.screen(m)
        if (shown && !closed) page(m == "info")
        h.removeCallbacks(hide); h.removeCallbacks(longPause)
        captions.animate().translationY(if (m == "ctl") -k.d(140).toFloat() else 0f).setDuration(250).start()
        captions.visibility = if (m == "side" || m == "info" || m == "style" || m == "seek") View.INVISIBLE else View.VISIBLE
        if (m == "seek" || m == "side" || m == "info") ui.ring.show(false)
        if (m == "ctl") { if (was != "ctl") { row = 1; col = 0 }; pp(); times(position(), duration()); paint(); arm() }
    }

    private val hide = Runnable { if (mode == "ctl" && p?.playWhenReady == true) set("") }
    private val longPause = Runnable { if (mode == "ctl" && p?.playWhenReady != true) details() }
    private fun arm() { h.removeCallbacks(hide); h.removeCallbacks(longPause); h.postDelayed(hide, 4500); h.postDelayed(longPause, 60_000) }

    private fun filmKey(q: String) {
        when (q) { "back" -> details(); "left", "right" -> seek(q); else -> { if (q == "enter") p?.pause(); set("ctl") } }
    }

    private fun rows() = listOf<List<Item>>(icons, listOf(ui.pp), chips)
    private fun paint() = rows().forEachIndexed { i, l -> l.forEachIndexed { j, x -> x.focus(i == row && j == col) } }
    private fun pp() { ui.ppIcon.set(if (p?.playWhenReady == true) Icons.pause else Icons.play) }
    private fun times(at: Long, d: Long) {
        ui.now.text = clock(at); ui.left.text = clock(d - at)
        if (d > 0) ui.bar.set(at.toFloat() / d, (p?.bufferedPosition ?: 0).toFloat() / d)
    }

    private fun ctl(q: String) {
        val r = rows()
        when (q) {
            "back" -> { if (p?.playWhenReady == true) set("") else details(); return }
            "up" -> if (row > 0) { row--; col = 0 }
            "down" -> if (row < 2 && r[row + 1].isNotEmpty()) { row++; col = 0 }
            "left", "right" -> { if (row == 1) { seek(q); return }; col = (col + if (q == "right") 1 else -1).coerceIn(0, r[row].size - 1) }
            "enter" -> { if (row == 1) { toggle(); if (mode != "ctl") return } else { r[row].getOrNull(col)?.go?.invoke(); if (mode != "ctl" || closed) return } }
        }
        paint(); arm()
    }

    private fun toggle() { if (p?.playWhenReady == true) p?.pause() else { p?.play(); set("") } }

    private fun makeIcons() {
        ui.icons.removeAllViews(); icons.clear()
        icons += ui.roundButton(Icons.back, film.tr("Назад", "Back")) { details() }
        icons += ui.roundButton(Icons.again, film.tr("Сначала", "Start again")) { restart() }
        if (film.next) icons += ui.roundButton(Icons.next, film.tr("След. серия", "Next episode")) { next() }
    }
    private fun restart() { jump(0); p?.play(); nextShown = false; skipDone.clear(); set("") }

    /* ── skipping ── */

    private var sk = 0; private var sk0 = 0; private var back = 0L; private var wasPlay = false; private var peeked = false
    private var rep = 0; private var repT = 0L
    private val boxes = HashMap<Int, FrameLayout>()

    private fun seek(q: String) {
        val d = duration(); if (d <= 0) return
        if (mode != "seek") {
            back = position(); wasPlay = p?.playWhenReady == true; peeked = false; sk = (back / 10_000.0).roundToInt(); sk0 = sk; rep = 0
            ui.pics.removeAllViews(); boxes.clear()
            p?.pause(); set("seek")
        }
        val now = SystemClock.elapsedRealtime(); rep = if (now - repT < 260) rep + 1 else 0; repT = now
        val by = if (rep > 30) 6 else if (rep > 12) 3 else 1
        sk = (sk + if (q == "right") by else -by).coerceIn(0, ((d - 3000) / 10_000).toInt())
        strip(d)
        h.removeCallbacks(peek); h.postDelayed(peek, 1500)
        h.removeCallbacks(look); h.postDelayed(look, 150); h.removeCallbacks(rest)
    }

    private fun strip(d: Long) {
        val last = ((d - 3000) / 10_000).toInt(); val step = k.d(309) * 1.023f
        val keep = (sk - 3..sk + 3).filter { it in 0..last }
        boxes.keys.filter { it !in keep }.forEach { ui.pics.removeView(boxes.remove(it)) }
        for (i in keep) {
            val fresh = i !in boxes
            val v = boxes.getOrPut(i) { ui.picture(pics[i], clock(i * 10_000L)).also { ui.pics.addView(it) } }
            val x = (i - sk) * step
            if (fresh) v.translationX = x else v.animate().translationX(x).setDuration(160).start()
            v.foreground = if (i == sk) GradientDrawable().apply { cornerRadius = 4 * k.px; setStroke(k.d(4), Color.WHITE) } else null
        }
        boxes[sk]?.bringToFront()
        ui.snow.text = clock(sk * 10_000L); ui.sleft.text = clock(d - sk * 10_000L)
        ui.sbar.set(sk * 10_000f / d, (p?.bufferedPosition ?: 0).toFloat() / d)
    }

    // no small pictures from this source: the stopped film itself goes to the place the user rests on
    private val peek = Runnable {
        if (mode != "seek" || sk == sk0 || pics[sk] != null || scout?.dead != true) return@Runnable
        peeked = true; jump(sk * 10_000L)
    }

    private fun seekKey(q: String) {
        when (q) {
            "left", "right" -> seek(q)
            "enter" -> { h.removeCallbacks(peek); if (sk != sk0) jump(sk * 10_000L) else if (peeked) jump(back); p?.play(); set(""); h.postDelayed({ ageNote() }, 1800) }
            "back" -> { h.removeCallbacks(peek); if (peeked) jump(back); if (wasPlay) { p?.play(); set("") } else set("ctl") }
        }
    }

    /* ── audio, subtitles, quality ── */

    private fun name(f: Format, i: Int, audio: Boolean): String {
        val l = f.label.orEmpty().replace(Regex("""^\s*\d+\s*[.)]\s*"""), "").replace(Regex("""\s*\((rus?|рус)\)\s*$""", RegexOption.IGNORE_CASE), "").trim()
        val lang = f.language?.takeIf { it != "und" }?.let { Locale.forLanguageTag(it).getDisplayLanguage(if (film.ru) Locale("ru") else Locale.ENGLISH).replaceFirstChar { c -> c.uppercase() } }.orEmpty()
        val n = when { l.isEmpty() -> lang; lang.isEmpty() || l.contains(lang, true) || f.language == "ru" -> l; else -> "$lang · $l" }.ifEmpty { film.tr("Дорожка ", "Track ") + (i + 1) }
        return if (audio && f.channelCount > 2) n + if (f.channelCount == 8) " 7.1" else " 5.1" else n
    }

    private fun tracks(type: Int): List<Triple<Tracks.Group, Int, String>> {
        val out = ArrayList<Triple<Tracks.Group, Int, String>>()
        p?.currentTracks?.groups?.filter { it.type == type }?.forEach { g -> for (i in 0 until g.length) if (g.isTrackSupported(i, true) || g.isTrackSelected(i)) out += Triple(g, i, name(g.getTrackFormat(i), out.size, type == C.TRACK_TYPE_AUDIO)) }
        return out
    }
    private fun use(g: Tracks.Group?, i: Int, type: Int) {
        val pl = p ?: return
        val b = pl.trackSelectionParameters.buildUpon().clearOverridesOfType(type).setTrackTypeDisabled(type, g == null)
        if (g != null) b.setOverrideForType(TrackSelectionOverride(g.mediaTrackGroup, i))
        pl.trackSelectionParameters = b.build()
    }
    private fun keep(what: String, v: String) { if (film.key.isNotEmpty()) mem.edit().putString(film.key + what, v).apply() }

    private fun audio(): List<Choice> {
        val t = tracks(C.TRACK_TYPE_AUDIO)
        return if (t.size < 2) emptyList() else t.map { (g, i, n) -> Choice(n, g.isTrackSelected(i)) { use(g, i, C.TRACK_TYPE_AUDIO); keepSound(g, i, n) } }
    }
    private fun voices() = if (film.voices.size < 2) emptyList() else film.voices.map { v -> Choice(v, v == film.voice) { if (v != film.voice) dub(v) } }

    private fun subs(): List<Choice> {
        val t = tracks(C.TRACK_TYPE_TEXT)
        if (t.isEmpty() && film.subs.isEmpty()) return emptyList()
        val off = subFile < 0 && subWanted < 0 && t.none { it.first.isTrackSelected(it.second) }
        return listOf(Choice(film.tr("Выкл.", "Off"), off) { subOff(); keep(":s", "-") }) +
            t.map { (g, i, n) -> Choice(n, subFile < 0 && g.isTrackSelected(i)) { subOff(); use(g, i, C.TRACK_TYPE_TEXT); keep(":s", n) } } +
            film.subs.mapIndexed { i, s -> Choice(s.label.ifEmpty { film.tr("Субтитры ", "Subtitles ") + (i + 1) }, subFile == i || subWanted == i) { subOff(); subLoad(i); keep(":s", s.label) } }
    }
    private fun subOff() { subFile = -1; subWanted = -1; subLines = emptyList(); cueText = ""; captions.setCues(emptyList()); use(null, 0, C.TRACK_TYPE_TEXT) }
    private fun subLoad(i: Int) {
        subWanted = i
        val s = film.subs[i]; val f = film
        thread(name = "subtitles") {
            val l = runCatching { http.newCall(Request.Builder().url(s.url).apply { sent(f).forEach { (k, v) -> header(k, v) } }.build()).execute().use { r -> if (!r.isSuccessful) emptyList<Subtitles.Line>().also { Log.i(TAG, "subtitles refused: ${r.code}") } else Subtitles.parse(decode(r.body!!.bytes())) } }.getOrDefault(emptyList())
            h.post { if (subWanted == i && !closed) { subWanted = -1; if (l.isNotEmpty() && film === f) { subLines = l; subFile = i; Log.i(TAG, "subtitles: ${l.size} lines") }; makeChips(); if (mode == "ctl") paint() } }
        }
    }
    private fun decode(b: ByteArray): String = runCatching { Charsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(b)).toString() }.getOrElse { String(b, charset("windows-1251")) }

    private var recalled = false
    private fun recall() {
        val t = tracks(C.TRACK_TYPE_AUDIO)
        if (recalled || t.isEmpty()) return
        recalled = true
        sound(t)
        if (film.key.isEmpty()) return
        val keptSub = mem.getString(film.key + ":s", null)
        keptSub?.takeIf { it != "-" }?.let { n -> subs().firstOrNull { it.name == n && !it.on }?.go?.invoke() }
        // nothing chosen for this film yet and Lampa's subtitles are on: the ones in the wanted language, if the film has them
        if (keptSub == null && film.subsOn) subs().let { s -> if (s.size > 1) s.drop(1).firstOrNull { subIs(it.name, film.subLang) && !Regex("forced|форс", RegexOption.IGNORE_CASE).containsMatchIn(it.name) }?.go?.invoke() }
    }
    /** The sound: the one kept for this title (the same dub under another name counts), never Ukrainian while there is
     *  another (Tony's rule), and a series keeps the sound it plays in for its next episodes. */
    /** The sound chosen for this title: its name, and its language for files that don't have that exact dub. */
    private fun keepSound(g: Tracks.Group, i: Int, n: String) { keep(":a", n); g.getTrackFormat(i).language?.takeIf { it != "und" }?.let { keep(":al", it.lowercase()) } }
    private fun sound(t: List<Triple<Tracks.Group, Int, String>>) {
        fun uk(x: Triple<Tracks.Group, Int, String>) = Dub.ukrainian(x.third, x.first.getTrackFormat(x.second).language)
        fun lang(x: Triple<Tracks.Group, Int, String>) = x.first.getTrackFormat(x.second).language?.lowercase().orEmpty()
        val kept = if (film.key.isNotEmpty()) mem.getString(film.key + ":a", null) else null
        val keptLang = kept?.let { mem.getString(film.key + ":al", null) ?: Dub.guessLang(it) }
        val on = t.firstOrNull { it.first.isTrackSelected(it.second) }
        // the same dub, else (another source's file) the same language as that dub, else never Ukrainian while there is another
        var pick = kept?.let { n -> t.firstOrNull { it.third == n } ?: t.firstOrNull { Dub.same(it.third, n) } }
        if (pick == null && keptLang != null && (on == null || !lang(on).startsWith(keptLang)))
            pick = t.firstOrNull { !uk(it) && lang(it).startsWith(keptLang) && !Dub.withSubs(it.third) } ?: t.firstOrNull { !uk(it) && lang(it).startsWith(keptLang) }
        if (pick == null && (on == null || uk(on)))
            pick = film.languages.firstNotNullOfOrNull { l -> t.firstOrNull { !uk(it) && lang(it).startsWith(l) } } ?: t.firstOrNull { !uk(it) }
        if (pick != null && pick !== on) { use(pick.first, pick.second, C.TRACK_TYPE_AUDIO); Log.i(TAG, if (on != null && uk(on)) "sound: not the Ukrainian track" else "sound: the series' own dub or its language") }
        val now = pick ?: on
        if (kept == null && film.season > 0 && t.size > 1 && now != null && !uk(now)) keepSound(now.first, now.second, now.third)
    }
    /** Does a subtitle's name say it is in this language ("English", "Английский", "eng", "Русские"…)? */
    private fun subIs(name: String, lang: String): Boolean {
        val n = name.lowercase()
        val words = when (lang) { "ru" -> "rus|рус"; "en" -> "eng|англ"; else -> Regex.escape(lang) + "|" + Regex.escape(Locale.forLanguageTag(lang).getDisplayLanguage(Locale.ENGLISH).take(4).lowercase()) }
        return Regex("(^|[^a-zа-я])($words)").containsMatchIn(n) || Regex("^$lang([^a-z]|$)").containsMatchIn(n)
    }

    private fun quality(): List<Choice> {
        if (film.qualities.size > 1) return film.qualities.map { q -> Choice(q.name, q.url == url) { if (q.url != url) { val at = position(); url = q.url; picked = q.name; usedReserve = true; jumped = SystemClock.elapsedRealtime(); p?.source(url, at, true) } } }
        val g = p?.currentTracks?.groups?.firstOrNull { it.type == C.TRACK_TYPE_VIDEO } ?: return emptyList()
        val now = p?.videoFormat
        return (0 until g.length).filter { g.isTrackSupported(it, true) }.map { it to g.getTrackFormat(it) }.sortedByDescending { it.second.bitrate }.distinctBy { lines(it.second) }.takeIf { it.size > 1 }
            ?.map { (i, f) -> Choice(lines(f).toString() + "p", now != null && lines(now) == lines(f)) { use(g, i, C.TRACK_TYPE_VIDEO) } }.orEmpty()
    }
    private fun lines(f: Format): Int { val x = maxOf(f.height, (f.width / 1.778f).roundToInt()); return listOf(2160, 1440, 1080, 720, 480, 360).minBy { abs(it - x) } }

    private fun makeChips() {
        if (!shown) return
        ui.chips.removeAllViews(); chips.clear()
        fun add(text: String?, icon: Icon?, go: () -> Unit) { val c = ui.chip(text, icon, go = go); ui.chips.addView(c.view); chips += c }
        val tr = audio(); val vo = voices(); val a = if (tr.isEmpty()) vo else tr + vo.filter { !it.on }; val s = subs(); val sub = s.firstOrNull { it.on && it !== s[0] }
        val base = a.firstOrNull { it.on }?.name ?: film.voice.ifEmpty { film.tr("Основной звук", "Main audio") }; val w = film.tr(" с субтитрами", " with subtitles")
        fun again(c: Choice) = { c.go(); if (!closed && shown) { makeChips(); paint(); arm() } }
        add(base + if (sub != null) w else "", Icons.check) { toggle() }
        if (s.isNotEmpty()) add(base + if (sub != null) "" else w, null) { again(if (sub != null) s[0] else bestSub(s))() }
        a.filter { !it.on }.take(3 - chips.size).forEach { c -> add(c.name, null, again(c)) }
        if (a.size > 1 || s.isNotEmpty() || quality().size > 1) add(film.tr("Другие…", "Other…"), null) { side("") }
        if (enhWhy.isEmpty() || enhWhy.startsWith("this TV was too slow")) add(film.tr("Улучшение: ", "Picture Enhance: ") + Enhance.name(enhance(), film.ru) + (if (enhOn && enhNow() < enhance()) " → " + Enhance.name(enhNow(), film.ru) else ""), null) { enhNext(); if (!closed && shown) { makeChips(); paint(); arm() } }
        if (s.isNotEmpty()) add(null, Icons.gear) { openStyle() }
        if (row == 2) col = col.coerceIn(0, chips.size - 1)
    }
    private fun bestSub(s: List<Choice>): Choice {
        val full = s.drop(1).filter { !Regex("forced|форс", RegexOption.IGNORE_CASE).containsMatchIn(it.name) }.ifEmpty { s.drop(1) }
        return full.firstOrNull { subIs(it.name, film.subLang) } ?: full.first()
    }

    private fun side(from: String, all: Boolean = false) {
        sideFrom = from
        p?.pause()
        ui.list.removeAllViews(); ui.list.translationY = 0f; lines.clear()
        var on = -1
        fun part(title: String, l: List<Choice>) {
            if (l.isEmpty()) return
            ui.list.addView(k.text(22, 800, s = title), k.lin(Kit.W, Kit.W, l = 18, t = if (lines.isEmpty()) 0 else 30).apply { bottomMargin = k.d(12) })
            l.forEach { c -> lines += ui.listLine(c.name, c.on, false) { c.go(); if (!closed) sideEnd() }; if (c.on && on < 0) on = lines.size - 1 }
        }
        // a few subtitles, the rest under "Show more", so that the languages are in sight
        val s = subs(); val few = if (all || s.size < 6) s else { val best = bestSub(s); s.filter { it.on || it === s[0] || it === best }.let { f -> f + s.filter { it !in f }.take(4 - f.size) }.sortedBy { s.indexOf(it) } }
        part(film.tr("Субтитры", "Subtitles"), few)
        if (few.size < s.size) lines += ui.listLine(film.tr("Показать все", "Show more"), false, false) { side(from, true); li = few.size; ui.list.post { sidePaint() } }
        part(film.tr("Аудио", "Audio"), audio())
        part(film.tr("Озвучка", "Dubs"), voices())
        part(film.tr("Качество", "Quality"), quality())
        if (lines.isEmpty()) ui.list.addView(k.text(22, 800, s = film.tr("У этого видео одна дорожка", "This video has one track")), k.lin(Kit.W, Kit.W, l = 18))
        li = maxOf(0, on); set("side"); ui.list.post { sidePaint() }
    }
    private fun sidePaint() {
        lines.forEachIndexed { i, x -> x.focus(i == li) }
        val v = lines.getOrNull(li)?.view ?: return
        ui.list.animate().translationY(minOf(0f, ui.height * .45f - v.top)).setDuration(200).start()
    }
    private fun sideKey(q: String) {
        when (q) { "up" -> li = maxOf(0, li - 1); "down" -> li = minOf(maxOf(0, lines.size - 1), li + 1); "back" -> { sideEnd(); return }; "enter" -> { lines.getOrNull(li)?.go?.invoke(); return } }
        sidePaint()
    }
    private fun sideEnd() { makeChips(); if (sideFrom == "info") details() else { p?.play(); set("ctl") } }

    /* ── how subtitles look ── */

    private var sr = 0; private var sc = 0
    private val sizes = listOf(24, 30, 40)
    private fun subStyle() {
        val size = mem.getInt("size", 1); val look = mem.getInt("look", 1)
        captions.setApplyEmbeddedStyles(false); captions.setApplyEmbeddedFontSizes(false)
        captions.setFixedTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, sizes[size] * k.px); captions.setBottomPaddingFraction(.07f)
        captions.setStyle(CaptionStyleCompat(Color.WHITE, if (look == 2) 0xBF000000.toInt() else 0, 0, if (look == 1) CaptionStyleCompat.EDGE_TYPE_OUTLINE else CaptionStyleCompat.EDGE_TYPE_NONE, Color.BLACK, k.text(10, 600).typeface))
    }
    private fun openStyle() { sr = 0; sc = mem.getInt("size", 1); p?.pause(); styleDraw(); set("style") }
    private fun styleDraw() {
        val size = mem.getInt("size", 1); val look = mem.getInt("look", 1)
        ui.sample.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, sizes[size] * k.px)
        ui.sample.setBackgroundColor(if (look == 2) 0xBF000000.toInt() else 0); ui.sample.setShadowLayer(if (look == 1) 4 * k.px else 0f, 0f, 0f, Color.BLACK)
        ui.styleRow.removeAllViews()
        listOf(film.tr("Размер", "Size") to size, film.tr("Стиль", "Style") to look).forEachIndexed { r, (t, on) ->
            val s = k.row(8); s.addView(k.text(17, 700, s = t), k.lin(Kit.W, Kit.W))
            for (i in 0..2) {
                val f = r == sr && i == sc
                s.addView(k.text(if (r == 0) listOf(14, 18, 24)[i] else 18, 700, if (f) Color.BLACK else Color.WHITE, "Aa").apply {
                    gravity = Gravity.CENTER
                    background = k.round(if (f) Color.WHITE else if (r == 1 && i == 2) Color.BLACK else CHIP, 21).apply { if (i == on) setStroke(k.d(2), Color.WHITE) }
                    if (r == 1 && i == 1 && !f) setShadowLayer(4 * k.px, 0f, 0f, Color.BLACK)
                }, k.lin(62, 42))
            }
            ui.styleRow.addView(s)
        }
    }
    private fun styleKey(q: String) {
        when (q) {
            "back" -> { p?.play(); set("ctl"); return }
            "left" -> if (sc > 0) sc-- else if (sr == 1) { sr = 0; sc = 2 }
            "right" -> if (sc < 2) sc++ else if (sr == 0) { sr = 1; sc = 0 }
            "enter" -> { mem.edit().putInt(if (sr == 0) "size" else "look", sc).apply(); subStyle() }
        }
        styleDraw()
    }

    /* ── Back or a long pause: the film stands still, its details come over it ── */

    private val tags by lazy { k.row(10) }
    private fun details() {
        p?.pause()
        val box = ui.info
        if (box.childCount == 0) {
            val head = FrameLayout(this)
            val name = k.text(46, 800, s = film.title, lines = 2)
            head.addView(name)
            box.addView(head, k.lin(Kit.W, Kit.W).apply { bottomMargin = k.d(16) })
            if (film.logo.startsWith("http")) thread(name = "logo") {
                val b = runCatching { http.newCall(Request.Builder().url(film.logo).build()).execute().use { r -> r.body!!.bytes().let { BitmapFactory.decodeByteArray(it, 0, it.size) } } }.getOrNull()
                if (b != null) h.post {
                    val f = minOf(k.d(330) / b.width.toFloat(), k.d(110) / b.height.toFloat())
                    head.removeAllViews(); head.addView(ImageView(this).apply { setImageBitmap(b); scaleType = ImageView.ScaleType.FIT_XY }, FrameLayout.LayoutParams((b.width * f).toInt(), (b.height * f).toInt()))
                }
            }
            val meta = k.row(10)
            film.meta.forEachIndexed { i, m -> if (i > 0) meta.addView(k.text(16, 700, 0xFF8C8C91.toInt(), "•")); meta.addView(k.text(16, 600, SOFT, m)) }
            // the format labels (Labels.kt): what really plays, filled in each time. After the next episode began they still hang in the episode before: Android closes the app over that
            (tags.parent as? ViewGroup)?.removeView(tags)
            meta.addView(tags, k.lin(Kit.W, Kit.W, l = 2))
            box.addView(meta, k.lin(Kit.W, Kit.W))
            // the age on its own line with its reasons, as Netflix does
            if (film.age.isNotEmpty()) box.addView(k.row(8).apply {
                addView(k.text(13, 800, s = film.age).apply { setPadding(k.d(5), k.d(2), k.d(5), k.d(3)); background = k.round(0x99A3A8B8.toInt(), 3) })
                if (film.ageWhy.isNotEmpty()) addView(k.text(15, 600, SOFT, film.ageWhy))
            }, k.lin(Kit.W, Kit.W, t = 5))
            if (film.heading.isNotEmpty()) box.addView(k.text(20, 800, s = film.heading), k.lin(550, Kit.W, t = 20))
            if (film.text.isNotEmpty()) box.addView(k.text(18, 500, 0xFFF4F4F5.toInt(), film.text, 4).apply { setLineSpacing(0f, 1.25f) }, k.lin(550, Kit.W, t = 12))
            box.addView(ui.menu, k.lin(Kit.W, Kit.W, t = 24))
        }
        tags.removeAllViews()
        p?.let { pl -> pl.videoFormat?.let { v -> val a = pl.audioFormat
            Labels.views(this, k, Labels.of(v.width, v.height, v.sampleMimeType, v.codecs, v.colorInfo?.colorTransfer ?: -1, vDec,
                a?.sampleMimeType, a?.channelCount ?: 0, aDec, film.cam, tvDv())).forEach { tags.addView(it) } } }
        tags.visibility = if (tags.childCount > 0) View.VISIBLE else View.GONE
        ui.menu.removeAllViews(); menu.clear()
        menu += ui.menuLine(Icons.play, film.tr("Продолжить", "Resume") + film.tag) { p?.play(); set(""); h.postDelayed({ ageNote() }, 1000) }
        menu += ui.menuLine(Icons.again, film.tr("Смотреть сначала", "Watch from the beginning")) { restart() }
        if (film.episodes) menu += ui.menuLine(Icons.eps, film.tr("Эпизоды и другое", "Episodes & more")) { leave("episodes") }
        if (film.moreLike) menu += ui.menuLine(Icons.like, film.tr("Похожее", "More like this")) { leave("more") }
        menu += ui.menuLine(Icons.cc, film.tr("Аудио и субтитры", "Audio & subtitles")) { side("info") }
        if (film.canList) menu += ui.menuLine(if (listed) Icons.check else Icons.plus, listName()) { listed = !listed; menu.last().let { it.label?.text = listName(); it.icons[0].set(if (listed) Icons.check else Icons.plus) } }
        li = 0; menu.forEachIndexed { i, x -> x.focus(i == 0) }
        set("info")
    }
    private fun listName() = if (listed) film.tr("В моём списке", "In My list") else film.tr("Добавить в Мой список", "Add to My list")
    private fun infoKey(q: String) {
        when (q) { "back" -> { leave("user"); return }; "enter" -> { menu.getOrNull(li)?.go?.invoke(); return }; "up" -> li = maxOf(0, li - 1); "down" -> li = minOf(menu.size - 1, li + 1) }
        menu.forEachIndexed { i, x -> x.focus(i == li) }
    }

    /* ── the cards in the corner: skip the opening, the next episode ── */

    private var secs = 0
    private val count = object : Runnable {
        override fun run() {
            if (mode != "card" || closed) return
            h.postDelayed(this, 1000)
            if (skipNow != null) { if (--secs <= 0) set(""); return }
            if (p?.isPlaying != true || li != 1) return
            if (--secs <= 0) next() else cards[1].label?.text = film.tr("Следующая серия · ", "Next episode · ") + secs
        }
    }
    private fun openCards(vararg c: Item) { ui.card.removeAllViews(); cards.clear(); c.forEach { ui.card.addView(it.view); cards += it }; li = c.size - 1; cards.forEachIndexed { i, x -> x.focus(i == li) }; set("card"); h.postDelayed(count, 1000) }
    private fun nextCard() {
        nextShown = true; secs = 10
        openCards(ui.chip(film.tr("Смотреть титры", "Watch credits"), null, true) { set("") }, ui.chip(film.tr("Следующая серия", "Next episode"), Icons.play, true) { next() })
    }
    private fun skipCard(s: Film.Segment) {
        secs = 10
        openCards(ui.chip(if (s.start < 600_000) film.tr("Пропустить заставку", "Skip intro") else film.tr("Пропустить", "Skip"), null, true) { set(""); jump(s.end) })
        skipNow = s
    }
    private fun cardKey(q: String) {
        when (q) {
            "enter" -> cards.getOrNull(li)?.go?.invoke()
            "back" -> set("")
            "left", "right" -> if (cards.size > 1) { li = if (q == "right") 1 else 0; cards.forEachIndexed { i, x -> x.focus(i == li) } } else { set(""); seek(q) }
            else -> if (cards.size == 1) set("ctl")
        }
    }

    /* ── small things ── */

    private fun plain(c: Cue) = if (c.bitmap != null) c else Cue.Builder().setText(c.text?.toString().orEmpty()).build()
    private fun hdr(f: Format) = f.colorInfo?.colorTransfer.let { it == C.COLOR_TRANSFER_ST2084 || it == C.COLOR_TRANSFER_HLG } || f.sampleMimeType == MimeTypes.VIDEO_DOLBY_VISION
    private fun short(f: Format) = f.sampleMimeType.orEmpty().substringAfter('/').removePrefix("vnd.").uppercase()

    companion object {
        const val PROBE = "https://connectivitycheck.gstatic.com/generate_204"
        private const val TAG = "LampaNPlayer"
        private const val UA = "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
        private const val START = 96L * 1024 * 1024
        private const val BUFFER = 80 * 1024 * 1024
        private val MOVES = setOf("left", "right", "up", "down")
        fun clock(ms: Long): String { val s = maxOf(0, (ms + 500) / 1000); val h = s / 3600; val m = s % 3600 / 60; return if (h > 0) "%d:%02d:%02d".format(h, m, s % 60) else "%d:%02d".format(m, s % 60) }
    }
}
