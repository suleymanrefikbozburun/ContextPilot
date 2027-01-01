# ContextPilot • İlk kullanım

Windows 10 veya 11 (64 bit) ve Microsoft Edge WebView2 gerekir. ContextPilot.exe dosyasını aç. Bu geliştirme sürümü dijital imzasızdır.

## 35. sahneyi düzelt

1. Son Tren örneğinde turuncu kamera uyarısındaki **Kayda al** düğmesine bas.
2. Son cümleyi **Kamera Deniz’i yavaşça takip eder.** olarak değiştir. Uyarı kapanır. Önceki metni Hata geçmişi bölümünde bulabilirsin.
3. 24 ve 25. sahnelerin kıyafet kurallarını, ardından 40 ve 41. sahnelerin çanta kurallarını karşılaştır.
4. **Yeni proje** ile kendi çalışmanı aç. Sahne sayısı 1–500 olabilir. Kitap veya yazılım projelerinde sahne numarasını bölüm veya adım numarası olarak kullanabilirsin.

## Kurallar ve hafıza

Kurallar bölümünde başlangıç ve bitiş sahnelerini seç. İki uç da geçerlidir. Örneğin 4–50 arasında kaçınılacak ifadeler alanına `sallanır|sarsılır` yaz. İfadelerden biri metinde varsa uyarı çıkar. Gerekli ifade kontrolünde bir eşleşme yeterlidir.

Kontrol yalnızca ifadeleri arar. Olumsuz ifadeler ve eş anlamlılar yanıltabilir. Video dosyaları incelenmez. Onayladığın kararları **Proje hafızası** bölümüne ekle.

## Sohbet ve devir

**Qwen ile düzenle** bir talep hazırlar. **Gönder** veya Ctrl+Enter ile yerel modele ilet. Yanıtı inceleyip **Sahneye aktar** ile düzenle. Ollama kapalıysa başlatıp **Tekrar dene** düğmesini kullan. Model kurulu değilse Ollama kurulumundan sonra terminalde `ollama pull qwen3:1.7b` çalıştır.

Altı yanıtta bir sohbet otomatik arşivlenir. **Yeni oturum** ile erken devredebilirsin. Yeni istekte güncel sahne, kurallar ve notlardan oluşan özetin ilk 3.000 karakteri ile önceki oturumdan en çok iki mesajı da içeren son beş mesajın her birinden en fazla 700 karakter kullanılır. Uzun metinlerde bilgi kaybı olabilir.

ChatGPT ve diğer araçlarda yeni sohbeti kendin aç. **Oturum devri** bölümünü kontrol ettikten sonra **Devri kopyala** ile metni yapıştır veya Markdown dosyasını kullan. Dış sohbetler otomatik okunmaz.

## Yedekler

Veriler bilgisayarında `%LOCALAPPDATA%\ContextPilot\workspace.sqlite3` dosyasına kaydedilir. Aynı anda tek pencere kullan. Yedekler bölümünden tüm projelerin JSON kopyasını alabilirsin. Geri yükleme mevcut projelerin yanına kopya ekler. Dosyalar şifrelenmez. Paylaşmadan önce özel bilgileri kontrol et.

[Kaynak koddan çalıştırma ve test adımları](README.md#develop-and-test)
