package app.lampan.player

/**
 * Dev mode, said plainly: what the file is and what the TV really gets (a Dolby Vision file on a TV without
 * Dolby Vision is shown as HDR10), and whether the sound is decoded here or sent to the TV as it is.
 */
object Honest {
    /** What the screen shows. [transfer]: C.COLOR_TRANSFER_* (6 = PQ/HDR10, 7 = HLG). */
    fun picture(mime: String?, codecs: String?, transfer: Int, decoder: String, tvDv: Boolean, ru: Boolean): String {
        val dvFile = mime == "video/dolby-vision" || codecs.orEmpty().lowercase().let { it.startsWith("dvhe") || it.startsWith("dvh1") || it.startsWith("dvav") || it.startsWith("dva1") }
        val dvDecoder = decoder.lowercase().let { "dolby" in it || "dvhe" in it || "dvav" in it }
        val profile = Regex("""^dv[a-z0-9]{2}\.(\d+)""").find(codecs.orEmpty().lowercase())?.groupValues?.get(1)?.toIntOrNull()
        // a box can decode Dolby Vision for a screen without it (the Chromecast): the screen then gets HDR10
        val dvShown = dvDecoder && tvDv
        val out = when { dvShown -> "Dolby Vision"; transfer == 6 || dvFile -> "HDR10"; transfer == 7 -> "HLG"; else -> "SDR" }
        fun t(r: String, e: String) = if (ru) r else e
        if (!dvFile || dvShown) return t("на экране: ", "on screen: ") + out
        // profile 5 has no HDR10 layer: without a Dolby Vision decoder its colours come out wrong
        if (profile == 5 && !dvDecoder) return t("файл Dolby Vision 5, у ТВ нет Dolby Vision: цвета будут неверны", "Dolby Vision 5 file, no Dolby Vision here: colours will be wrong")
        return t("файл Dolby Vision", "Dolby Vision file") + (profile?.let { " $it" } ?: "") + " → " + t("на экране ", "on screen ") + out +
            if (tvDv) t(" (декодер Dolby Vision не взят)", " (Dolby Vision decoder not used)") else t(" (у ТВ нет Dolby Vision)", " (this TV has no Dolby Vision)")
    }

    /** How the sound leaves the box. [decoder]: empty when no decoder was started (sent on as it is). */
    fun sound(codec: String, channels: Int, decoder: String, ru: Boolean): String {
        val ch = when (channels) { 8 -> "7.1"; 6 -> "5.1"; 2 -> "2.0"; 1 -> "1.0"; else -> "$channels ch" }
        return "$codec $ch " + if (decoder.isEmpty()) (if (ru) "передаётся на ТВ как есть" else "sent to the TV as it is") else (if (ru) "декодируется здесь" else "decoded here")
    }
}
