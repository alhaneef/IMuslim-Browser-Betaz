# Audio Attribution

Bismillah. All recitation audio is real Qari recordings. No TTS is used for
Quran, hadith or adhkar (Core Working Protocol 5.2).

| Asset | Reciter | Source | Retrieved |
| --- | --- | --- | --- |
| Basmallah (startup) | Mishary Rashid al-Afasy | everyayah.com data archive (Alafasy_128kbps/001001.mp3) | 29 Jumada al-akhirah 1448 AH |
| Tahlil + random adhkar pool | Hamad al-Durayhim | github.com/rn0x/Adhkar-json audio (Hisn Muslim recitation) | 29 Jumada al-akhirah 1448 AH |

The Adhkar-json project attributes its recitation to the Hisn Muslim text of
Saeed ibn Ali ibn Wahf al-Qahtani, read by Hamad al-Durayhim, freely
distributed for remembrance and benefit. Per-entry streaming uses the same
project's public audio directory.

Startup set durations (seconds), mirrored in
`assets/sounds/islamic/durations.json` and the native sequencer constants:

```json
{
  "basmallah": 6.09,
  "tahlil": 22.97,
  "dhikr-01": 20.96,
  "dhikr-02": 35.9,
  "dhikr-03": 23.96,
  "dhikr-04": 5.02
}
```
