# -*- coding: utf-8 -*-
"""kill.Fx: распознавание речи с точными таймингами слов (faster-whisper).
Использование: transcribe.py <файл> <out.json> <модель> <язык|auto> <старт_сек> <конец_сек>
В stdout печатает строки прогресса:  P:0.42  /  M:текст статуса
"""
import sys, json, os


def say(s):
    sys.stdout.write(s + "\n")
    sys.stdout.flush()


def main():
    path, out, model_name, lang = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
    start = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
    end = float(sys.argv[6]) if len(sys.argv) > 6 else 0.0

    say("M:Загрузка модели «%s» (при первом запуске скачивается)..." % model_name)
    from faster_whisper import WhisperModel

    device, ctype = "cpu", "int8"
    try:
        import ctranslate2
        if ctranslate2.get_cuda_device_count() > 0:
            device, ctype = "cuda", "float16"
    except Exception:
        pass

    try:
        model = WhisperModel(model_name, device=device, compute_type=ctype)
    except Exception:
        # запасной вариант, если видеокарта не подошла
        device, ctype = "cpu", "int8"
        model = WhisperModel(model_name, device="cpu", compute_type="int8")

    say("M:Распознаю речь (%s)..." % ("видеокарта" if device == "cuda" else "процессор"))

    kwargs = dict(
        language=None if lang == "auto" else lang,
        word_timestamps=True,          # тайминг каждого слова
        vad_filter=True,               # вырезает паузы и шум: точнее попадание в слова
        vad_parameters=dict(min_silence_duration_ms=250, speech_pad_ms=120),
        beam_size=5,
        condition_on_previous_text=False,  # меньше «зацикливаний» и выдуманного текста
    )
    clipped = end > start > -1 and end > 0
    try:
        if clipped:
            segments, info = model.transcribe(path, clip_timestamps=[start, end], **kwargs)
        else:
            segments, info = model.transcribe(path, **kwargs)
    except TypeError:
        clipped = False
        segments, info = model.transcribe(path, **kwargs)

    total = (end - start) if (clipped and end > start) else (info.duration or 1.0)
    base = start if clipped else 0.0
    words = []
    for seg in segments:
        for w in (seg.words or []):
            t = (w.word or "").strip()
            if not t:
                continue
            words.append({"w": t, "s": round(float(w.start), 3), "e": round(float(w.end), 3)})
        say("P:%.3f" % min(0.99, max(0.0, (seg.end - base) / total)))

    if not clipped and (start > 0 or end > 0):
        words = [x for x in words if x["e"] >= start - 0.05 and (end <= 0 or x["s"] <= end + 0.05)]

    with open(out, "w", encoding="utf-8") as f:
        json.dump({"words": words, "language": info.language, "duration": info.duration}, f, ensure_ascii=False)
    say("P:1")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        sys.stderr.write("ERR:%s\n" % e)
        sys.exit(2)
