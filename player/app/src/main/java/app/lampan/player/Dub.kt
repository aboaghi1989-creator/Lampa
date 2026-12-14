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

    /** Ukrainian sound, by its name or its language code. */
    fun ukrainian(name: String, lang: String? = null): Boolean {
        val l = lang?.lowercase()
        if (l == "uk" || l == "ukr") return true
        return norm(name).split(' ').any { it == "ukr" || it == "ua" || it.startsWith("укр") || it.startsWith("україн") || it.startsWith("ukrain") }
    }
}
