package app.lampan.player

/**
 * Dubs and sound tracks (Tony's rule): a series keeps one dub, also when another source or file names it another way,
 * and Ukrainian sound is used only when there is nothing else.
 */
object Dub {
    private val common = setOf(
        "mvo", "dvo", "avo", "vo", "rus", "ru", "eng", "en", "ukr", "ua",
        "многоголосый", "многоголосая", "многоголосое", "двухголосый", "двухголосая", "одноголосый", "одноголосая",
        "закадровый", "закадровая", "профессиональный", "профессиональная", "любительский", "любительская",
        "озвучка", "озвучание", "перевод", "ac3", "eac3", "aac", "dts", "truehd", "atmos", "kbps", "ch",
        "русский", "russian", "английский", "english"
    )

    fun norm(s: String): String = s.lowercase().replace('ё', 'е').replace(Regex("[^a-zа-яіїєґ0-9]+"), " ").trim()

    /** The dub's own name: "rus MVO [NewStudio] 5.1" → "newstudio". */
    fun key(s: String): String = norm(s).split(' ').filter { it.isNotEmpty() && it !in common && !it.all(Char::isDigit) }.joinToString(" ")

    fun same(a: String, b: String): Boolean {
        if (a.isBlank() || b.isBlank()) return false
        if (norm(a) == norm(b)) return true
        val x = key(a); val y = key(b)
        val (short, long) = if (x.length < y.length) x to y else y to x
        return short.isNotEmpty() && " $long ".contains(" $short ")
    }

    /** The language a kept dub's name suggests, for players that kept only the name: a Russian voice-over or dub, or English. */
    fun guessLang(name: String): String? {
        val w = norm(name).split(' ')
        if (w.any { it == "eng" || it == "english" || it.startsWith("англ") }) return "en"
        if (w.any { it == "rus" || it == "mvo" || it == "dvo" || it == "avo" || it.startsWith("рус") || it.startsWith("дубл") } || Regex("[а-я]").containsMatchIn(norm(name))) return "ru"
        return null
    }

    /** A track that is the same sound with commentary or signs for subtitles ("English 5.1 with subtitles"). */
    fun withSubs(name: String): Boolean = Regex("with subtitles|с субтитрами|commentary|комментар", RegexOption.IGNORE_CASE).containsMatchIn(name)

    /** Ukrainian sound, by its name or its language code. */
    fun ukrainian(name: String, lang: String? = null): Boolean {
        val l = lang?.lowercase()
        if (l == "uk" || l == "ukr") return true
        return norm(name).split(' ').any { it == "ukr" || it == "ua" || it.startsWith("укр") || it.startsWith("україн") || it.startsWith("ukrain") }
    }
}
