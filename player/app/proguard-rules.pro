-keep class io.github.anilbeesetti.nextlib.** { *; }
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**

# Picture Enhance: Media3 loads its video effects path by name (SingleInputVideoGraph$Factory, DefaultVideoFrameProcessor...)
-keep class androidx.media3.effect.** { *; }
