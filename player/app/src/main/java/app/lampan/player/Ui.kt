package app.lampan.player

import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Outline
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.graphics.PathParser

const val RED = 0xFFE50914.toInt()
const val CHIP = 0x99464A4A.toInt()
const val SOFT = 0xFFE4E4E7.toInt()

/** An icon drawn from the same outlines as Lampa N's (24 x 24). width 0: filled. */
class Icon(val width: Float, vararg val paths: String)

object Icons {
    private fun box(x: Float, y: Float, w: Float, h: Float, r: Float) =
        "M${x + r} ${y}H${x + w - r}A$r $r 0 0 1 ${x + w} ${y + r}V${y + h - r}A$r $r 0 0 1 ${x + w - r} ${y + h}H${x + r}A$r $r 0 0 1 $x ${y + h - r}V${y + r}A$r $r 0 0 1 ${x + r} ${y}Z"
    val back = Icon(2f, "M20 12H4M11 5l-7 7 7 7")
    val again = Icon(2f, "M4 4v5h5", "M4.6 9A8.5 8.5 0 1 1 3.5 13")
    val next = Icon(2f, "M5 5l10 7-10 7zM19 5v14")
    val play = Icon(0f, "M7 4.5v15l12.5-7.5z")
    val pause = Icon(0f, "M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z")
    val gear = Icon(2f, "M15.2 12a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0z", "M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1")
    val check = Icon(2.6f, "M5 12.5l4.5 4.5L19 7.5")
    val plus = Icon(2.4f, "M12 5v14M5 12h14")
    val eps = Icon(2f, box(3f, 6f, 14f, 12f, 2f), "M7 3h14v12")
    val like = Icon(2.2f, box(3f, 4f, 7.5f, 10f, 1.5f), box(13.5f, 4f, 7.5f, 10f, 1.5f), "M4 18.5h16")
    val cc = Icon(2f, box(3f, 5f, 18f, 14f, 2f), "M7 15h4M14 15h3M7 11h2M12 11h5")
}

@SuppressLint("RestrictedApi", "ViewConstructor")
class IconView(c: Context) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private var paths = emptyList<android.graphics.Path>()
    private var now: Icon? = null
    var color = Color.WHITE; set(v) { if (field != v) { field = v; invalidate() } }
    fun set(i: Icon) { if (now === i) return; now = i; paths = i.paths.map { PathParser.createPathFromPathData(it) }; invalidate() }
    override fun onDraw(c: Canvas) {
        val i = now ?: return
        p.color = color; p.style = if (i.width == 0f) Paint.Style.FILL else Paint.Style.STROKE; p.strokeWidth = i.width
        c.scale(width / 24f, height / 24f)
        paths.forEach { c.drawPath(it, p) }
    }
}

class Ring(c: Context) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val turn = ObjectAnimator.ofFloat(this, ROTATION, 0f, 360f).apply { duration = 900; repeatCount = ValueAnimator.INFINITE; interpolator = LinearInterpolator() }
    init { visibility = GONE }
    fun show(on: Boolean) { if (on == (visibility == VISIBLE)) return; visibility = if (on) VISIBLE else GONE; if (on) turn.start() else turn.cancel() }
    override fun onDraw(c: Canvas) {
        val w = width * 3f / 52; p.strokeWidth = w
        val r = RectF(w / 2, w / 2, width - w / 2, height - w / 2)
        p.color = 0x33E50914; c.drawOval(r, p)
        p.color = RED; c.drawArc(r, 225f, 90f, false, p)
    }
}

class Bar(c: Context) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); var at = 0f; var ready = 0f
    fun set(at: Float, ready: Float) { this.at = at.coerceIn(0f, 1f); this.ready = ready.coerceIn(0f, 1f); invalidate() }
    override fun onDraw(c: Canvas) {
        val r = height / 2f
        fun line(to: Float, col: Int) { if (to <= 0) return; p.color = col; c.drawRoundRect(0f, 0f, maxOf(width * to, height.toFloat()), height.toFloat(), r, r, p) }
        line(1f, 0x47FFFFFF); line(ready, 0x59FFFFFF); line(at, RED)
    }
}

/** The darkening over the film: the shape depends on the screen that is open. */
class Dim(c: Context) : View(c) {
    private val p = Paint(); private var flat = 0; private var side = false
    init { alpha = 0f }
    fun look(flat: Int, side: Boolean) { if (this.flat == flat && this.side == side && p.shader != null) return; this.flat = flat; this.side = side; make() }
    private fun make() {
        if (width == 0) return
        p.shader = when {
            flat != 0 -> null
            side -> LinearGradient(0f, 0f, width.toFloat(), 0f, intArrayOf(0xF0000000.toInt(), 0xD1000000.toInt(), 0x4D000000, 0x33000000), floatArrayOf(0f, .38f, .75f, 1f), Shader.TileMode.CLAMP)
            else -> LinearGradient(0f, 0f, 0f, height.toFloat(), intArrayOf(0xB3000000.toInt(), 0, 0, 0xD1000000.toInt()), floatArrayOf(0f, .28f, .62f, 1f), Shader.TileMode.CLAMP)
        }
        p.color = if (flat != 0) flat else Color.BLACK
        invalidate()
    }
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) = make()
    override fun onDraw(c: Canvas) = c.drawRect(0f, 0f, width.toFloat(), height.toFloat(), p)
}

/** Building blocks. All sizes are Lampa N's design pixels: the screen is 1280 wide. */
class Kit(val c: Context, val px: Float) {
    private val faces = HashMap<Int, Typeface>()
    fun d(v: Number) = (v.toFloat() * px + .5f).toInt()

    private fun face(w: Int): Typeface = faces.getOrPut(w) {
        runCatching { Typeface.Builder(c.assets, "manrope.ttf").setFontVariationSettings("'wght' $w").setWeight(w).build() }.getOrNull() ?: Typeface.DEFAULT
    }
    fun text(size: Number, weight: Int, color: Int = Color.WHITE, s: String = "", lines: Int = 1) = TextView(c).apply {
        setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, size.toFloat() * px); typeface = face(weight); setTextColor(color); text = s
        includeFontPadding = false; maxLines = lines; if (lines == 1) isSingleLine = true
        ellipsize = TextUtils.TruncateAt.END
    }
    fun round(color: Int, r: Number) = GradientDrawable().apply { setColor(color); cornerRadius = r.toFloat() * px }
    fun row(gap: Number = 0) = LinearLayout(c).apply {
        orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        if (gap.toFloat() > 0) { dividerDrawable = GradientDrawable().apply { setSize(d(gap), 1) }; showDividers = LinearLayout.SHOW_DIVIDER_MIDDLE }
    }
    fun column() = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }

    companion object { const val W = ViewGroup.LayoutParams.WRAP_CONTENT; const val M = ViewGroup.LayoutParams.MATCH_PARENT }
    fun at(g: Int, w: Number, h: Number, l: Number = 0, t: Number = 0, r: Number = 0, b: Number = 0) =
        FrameLayout.LayoutParams(dim(w), dim(h), g).apply { setMargins(d(l), d(t), d(r), d(b)) }
    fun lin(w: Number, h: Number, l: Number = 0, t: Number = 0, weight: Float = 0f) = LinearLayout.LayoutParams(dim(w), dim(h), weight).apply { setMargins(d(l), d(t), 0, 0) }
    private fun dim(v: Number) = if (v == W || v == M) v.toInt() else d(v)
}

/** Something the remote can stand on: white with black on it when it has the focus. */
class Item(val view: View, private val k: Kit, private val radius: Number, private val rest: Int, private val restText: Int, val go: () -> Unit) {
    val texts = ArrayList<TextView>(); val icons = ArrayList<IconView>(); val label: TextView? get() = texts.firstOrNull()
    var under: TextView? = null
    var f = false; private set
    init { view.background = k.round(rest, radius) }
    fun focus(on: Boolean) {
        f = on
        (view.background as? GradientDrawable)?.setColor(if (on) Color.WHITE else rest)
        texts.forEach { it.setTextColor(if (on) Color.BLACK else restText) }
        icons.forEach { it.color = if (on) Color.BLACK else restText }
        under?.alpha = if (on) 1f else 0f
    }
}

class Ui(c: Context, val k: Kit, val film: Film) : FrameLayout(c) {
    private val ease = DecelerateInterpolator(2f)
    val dim = Dim(c); val ring = Ring(c)
    val top = FrameLayout(c); val icons = k.row(7)
    val bottom = FrameLayout(c); val bar = Bar(c); val now = k.text(17, 600); val left = k.text(17, 600); val chips = k.row(10)
    lateinit var pp: Item; val ppIcon = IconView(c)
    val strip = FrameLayout(c); val pics = FrameLayout(c); val sbar = Bar(c); val snow = k.text(17, 600); val sleft = k.text(17, 600)
    // the list may be longer than the screen: it is laid out in full and moves under the focus
    val side = object : FrameLayout(c) {
        override fun measureChildWithMargins(v: View, w: Int, wu: Int, h: Int, hu: Int) = super.measureChildWithMargins(v, w, wu, MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED), 0)
    }
    val list = k.column()
    val info = k.column(); val menu = k.column()
    val style = k.column(); val sample = k.text(30, 600); val styleRow = k.row(44)
    val card = k.row(12)
    val dev = k.column(); val devLive = k.text(15, 700, 0xFF4ADE80.toInt(), lines = 3)
    val age = k.row(14); private val ageLine = View(c)

    init {
        clipChildren = false
        val m = Kit.M; val w = Kit.W
        addView(dim, LayoutParams(m, m))

        // who and what, and the round buttons
        addView(top, k.at(Gravity.TOP, m, 170))
        top.clipChildren = false
        icons.clipChildren = false
        top.addView(icons, k.at(Gravity.START or Gravity.TOP, w, 110, l = 97, t = 49))
        val name = k.column().apply { gravity = Gravity.END }
        name.addView(k.text(24, 800, s = film.title).apply { gravity = Gravity.END }, k.lin(w, w))
        if (film.line.isNotEmpty()) name.addView(k.text(17, 600, SOFT, film.line).apply { gravity = Gravity.END }, k.lin(w, w, t = 6))
        top.addView(name, k.at(Gravity.END or Gravity.TOP, 640, w, r = 81, t = 60))

        // the time line and the chips
        addView(bottom, k.at(Gravity.BOTTOM, m, 170))
        val line = k.row()
        val ppBox = LinearLayout(c).apply { gravity = Gravity.CENTER; addView(ppIcon, k.lin(34, 34)) }
        ppIcon.set(Icons.pause)
        line.addView(ppBox, k.lin(64, 64))
        timeLine(line, now, bar, left)
        bottom.addView(line, k.at(Gravity.TOP, m, 64, l = 109, r = 81, t = 15))
        bottom.addView(chips, k.at(Gravity.TOP or Gravity.START, w, 38, l = 109, r = 81, t = 92))
        pp = Item(ppBox, k, 32, 0, Color.WHITE) {}.apply { icons += ppIcon }

        // the pictures while skipping
        addView(strip, k.at(Gravity.BOTTOM, m, 390))
        strip.clipChildren = false; pics.clipChildren = false
        strip.addView(pics, k.at(Gravity.TOP or Gravity.START, 309, 174, l = 485.5, t = 23))
        val sl = k.row(); timeLine(sl, snow, sbar, sleft)
        strip.addView(sl, k.at(Gravity.TOP, m, 30, l = 109, r = 81, t = 240))

        // audio, subtitles, quality
        side.setBackgroundColor(Color.BLACK)
        addView(side, k.at(Gravity.END, 1280 - 717, m))
        list.setPadding(0, k.d(70), 0, k.d(70))
        side.addView(list, k.at(Gravity.TOP or Gravity.START, 420, w, l = 69))

        // the film's details over the stopped film
        info.clipChildren = false
        addView(info, k.at(Gravity.TOP or Gravity.START, 560, w, l = 46, t = 54))

        // how the subtitles look
        style.gravity = Gravity.CENTER_HORIZONTAL
        style.addView(sample.apply { text = film.tr("Так будут выглядеть субтитры", "Your subtitles will look like this"); setPadding(k.d(12), k.d(4), k.d(12), k.d(6)) }, k.lin(w, w))
        style.addView(styleRow, k.lin(w, w, t = 46))
        addView(style, k.at(Gravity.BOTTOM, m, w, b = 56))

        addView(card, k.at(Gravity.BOTTOM or Gravity.END, w, 52, r = 64, b = 64))

        ageLine.setBackgroundColor(RED)
        age.addView(ageLine, k.lin(4, m))
        age.addView(k.column().apply {
            setPadding(0, k.d(4), 0, k.d(4))
            addView(k.text(20, 800, s = (film.tr("Возрастная категория ", "Age rating ") + film.age).uppercase()), k.lin(w, w))
            if (film.ageWhy.isNotEmpty()) addView(k.text(17, 600, s = film.ageWhy), k.lin(w, w, t = 5))
        }, k.lin(w, w))
        age.alpha = 0f
        addView(age, k.at(Gravity.TOP or Gravity.START, w, w, l = 64, t = 66))

        if (film.dev.isNotEmpty()) {
            dev.background = k.round(0xD9000000.toInt(), 8); dev.setPadding(k.d(18), k.d(14), k.d(18), k.d(14))
            dev.addView(k.text(18, 800, s = film.dev[0], lines = 2), k.lin(m, w))
            dev.addView(devLive, k.lin(m, w, t = 6))
            film.dev.drop(1).take(1).forEach { dev.addView(k.text(15, 600, SOFT, it, 2), k.lin(m, w, t = 4)) }
            film.dev.drop(3).filter { " sources, in the order" in it || "Trying" in it || " left: " in it || "Next provider" in it || "Pressed line" in it || "Link:" in it || "Other dub" in it || "Next episode" in it }.takeLast(9)
                .forEach { dev.addView(k.text(13, 600, 0xFFA1A1AA.toInt(), it, 3), k.lin(m, w, t = 4)) }
            dev.alpha = 0f
            addView(dev, k.at(Gravity.TOP or Gravity.END, 560, w, r = 40, t = 130))
        }
        addView(ring, k.at(Gravity.CENTER, 52, 52))
        listOf(top, bottom, strip, side, info, style, card).forEach { it.alpha = 0f; it.visibility = INVISIBLE }
        top.translationY = -k.d(70).toFloat(); bottom.translationY = k.d(80).toFloat(); strip.translationY = k.d(200).toFloat()
    }

    private fun timeLine(row: LinearLayout, a: TextView, b: Bar, z: TextView) {
        listOf(a, z).forEach { it.gravity = Gravity.CENTER; it.fontFeatureSettings = "tnum" }
        row.addView(a, k.lin(96, Kit.W)); row.addView(b, k.lin(0, 5, weight = 1f)); row.addView(z, k.lin(96, Kit.W))
    }

    private fun show(v: View, on: Boolean, ms: Long, delay: Long = 0, y: Number? = null) {
        v.animate().cancel()
        if (on) v.visibility = VISIBLE
        v.animate().alpha(if (on) 1f else 0f).apply { if (y != null) translationY(if (on) 0f else k.d(y).toFloat()) }
            .setStartDelay(delay).setDuration(ms).setInterpolator(ease).withEndAction { if (!on) v.visibility = INVISIBLE }.start()
    }

    /** The open screen: "" film only, ctl, seek, side, info, style, card. */
    fun screen(m: String) {
        when (m) { "seek" -> dim.look(0x73000000, false); "info" -> dim.look(0, true); "ctl", "style" -> dim.look(0, false) }
        dim.animate().cancel()
        dim.animate().alpha(if (m == "ctl" || m == "seek" || m == "info" || m == "style") 1f else 0f).setDuration(if (m == "info") 600 else 250).start()
        show(top, m == "ctl", 250, y = -70); show(bottom, m == "ctl", 250, y = 80)
        if (m == "seek") show(strip, true, 300, y = 200) else { strip.animate().cancel(); strip.alpha = 0f; strip.visibility = INVISIBLE; strip.translationY = k.d(200).toFloat() }
        show(side, m == "side", 200); show(info, m == "info", 250, if (m == "info") 350 else 0)
        show(style, m == "style", 200); show(card, m == "card", 250)
    }

    fun showAge(on: Boolean) {
        age.animate().cancel(); age.animate().alpha(if (on) 1f else 0f).setDuration(300).start()
        if (on) { ageLine.scaleY = 0f; ageLine.animate().scaleY(1f).setDuration(300).start() }
    }

    fun chip(text: String?, icon: Icon?, big: Boolean = false, go: () -> Unit): Item {
        val v = k.row(8).apply { setPadding(k.d(if (big) 26 else 17), 0, k.d(if (big) 26 else 17), 0) }
        val it = Item(v, k, if (big) 26 else 19, CHIP, SOFT, go)
        if (icon != null) v.addView(IconView(context).apply { set(icon); color = SOFT; it.icons += this }, k.lin(19, 19))
        if (text != null) v.addView(k.text(if (big) 18 else 16, 700, SOFT, text).apply { if (!big) maxWidth = k.d(230); it.texts += this }, k.lin(Kit.W, Kit.W))
        v.layoutParams = k.lin(Kit.W, if (big) 52 else 38)
        return it
    }

    fun roundButton(icon: Icon, name: String, go: () -> Unit): Item {
        val box = FrameLayout(context).apply { clipChildren = false }
        val b = LinearLayout(context).apply { gravity = Gravity.CENTER }
        val it = Item(b, k, 34, 0, Color.WHITE, go)
        b.addView(IconView(context).apply { set(icon); it.icons += this }, k.lin(34, 34))
        // the name hangs under the button, wider than it
        box.addView(b, k.at(Gravity.TOP or Gravity.CENTER_HORIZONTAL, 68, 68))
        val t = k.text(14, 700, s = name).apply { alpha = 0f; ellipsize = null }
        it.under = t
        box.layoutParams = k.lin(68, 110)
        icons.addView(box)
        t.measure(MeasureSpec.UNSPECIFIED, MeasureSpec.UNSPECIFIED)
        box.addView(t, LayoutParams(t.measuredWidth + 4, Kit.W, Gravity.TOP or Gravity.START).apply { topMargin = k.d(76); leftMargin = (k.d(68) - t.measuredWidth) / 2 })
        return it
    }

    fun menuLine(icon: Icon, name: String, go: () -> Unit): Item {
        val v = k.row(16).apply { setPadding(k.d(18), 0, k.d(18), 0) }
        val it = Item(v, k, 22, 0, SOFT, go)
        v.addView(IconView(context).apply { set(icon); color = SOFT; it.icons += this }, k.lin(23, 23))
        v.addView(k.text(18, 700, SOFT, name).apply { it.texts += this }, k.lin(Kit.W, Kit.W))
        menu.addView(v, k.lin(387, 44, t = 3))
        return it
    }

    fun listLine(name: String, on: Boolean, more: Boolean, go: () -> Unit): Item {
        val v = k.row(12).apply { setPadding(k.d(18), 0, k.d(18), 0) }
        val it = Item(v, k, 21, 0, 0xFFD4D4D8.toInt(), go)
        if (!more) v.addView(IconView(context).apply { set(Icons.check); visibility = if (on) VISIBLE else INVISIBLE; it.icons += this }, k.lin(19, 19))
        v.addView(k.text(18, 600, 0xFFD4D4D8.toInt(), name).apply { it.texts += this }, k.lin(Kit.W, Kit.W))
        list.addView(v, k.lin(389, 42))
        return it
    }

    fun picture(b: Bitmap?, time: String): FrameLayout = FrameLayout(context).apply {
        outlineProvider = object : ViewOutlineProvider() { override fun getOutline(v: View, o: Outline) = o.setRoundRect(0, 0, v.width, v.height, 4 * k.px) }
        val img = ImageView(context).apply { scaleType = ImageView.ScaleType.CENTER_CROP; setBackgroundColor(0xFF2B2B2F.toInt()); setImageBitmap(b); outlineProvider = this@apply.outlineProvider; clipToOutline = true; tag = "img" }
        addView(img, LayoutParams(Kit.M, Kit.M))
        addView(k.text(16, 700, s = time).apply { setShadowLayer(6 * k.px, 0f, k.px, Color.BLACK) }, k.at(Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL, Kit.W, Kit.W, b = 10))
        layoutParams = LayoutParams(k.d(309), k.d(174))
    }
}
