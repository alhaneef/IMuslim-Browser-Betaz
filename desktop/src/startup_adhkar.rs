//! The browser's one voice: the opening adhkar at launch. The Bismillah,
//! then the Tahlil, then one of the bundled adhkar, in that order, played
//! natively so the privileged chrome keeps `autoplay=()`. The assets are
//! bundled and fixed; chrome can only ask for the sequence to start, never
//! supply audio of its own.
//!
//! The recordings are real Qari recitations, never TTS; their sources and
//! licenses are recorded in `docs/islamic/AUDIO-ATTRIBUTION.md` and their
//! lengths mirrored from `assets/sounds/islamic/durations.json`. The
//! longest adhkar is left out of the opening pool so a launch is never
//! kept talking for the better part of a minute.

const BASMALLAH_SECONDS: f64 = 6.09;
const TAHLIL_SECONDS: f64 = 22.97;
/// The opening adhkar pool, kept to short recordings; dhikr-02 (35.9s)
/// stays bundled for the adhkar app but out of the launch sequence.
const DHIKR_SECONDS: [f64; 3] = [20.96, 23.96, 5.02];
const GAP_SECONDS: f64 = 0.8;

/// One adhkar from the pool, chosen by the clock's nanoseconds: no
/// dependency, no seed table, and no more regularity than the day needs.
fn pick() -> usize {
    use std::time::{SystemTime, UNIX_EPOCH};

    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|since| since.subsec_nanos())
        .unwrap_or(0);
    (nanos as usize) % DHIKR_SECONDS.len()
}

fn wait(seconds: f64) {
    std::thread::sleep(std::time::Duration::from_secs_f64(seconds));
}

/// The silence that keeps the Bismillah, the Tahlil and the adhkar apart.
fn gaps() -> (f64, f64) {
    (
        BASMALLAH_SECONDS + GAP_SECONDS,
        TAHLIL_SECONDS + GAP_SECONDS,
    )
}

#[cfg(target_os = "macos")]
pub(crate) fn play(app: &tauri::AppHandle) {
    use std::cell::RefCell;

    use objc2::rc::Retained;
    use objc2::AllocAnyThread;
    use objc2_app_kit::NSSound;
    use objc2_foundation::NSData;

    const BASMALLAH: &[u8] = include_bytes!("../../assets/sounds/islamic/basmallah.m4a");
    const TAHLIL: &[u8] = include_bytes!("../../assets/sounds/islamic/tahlil.m4a");
    const DHIKR: [&[u8]; 3] = [
        include_bytes!("../../assets/sounds/islamic/dhikr-01.m4a"),
        include_bytes!("../../assets/sounds/islamic/dhikr-03.m4a"),
        include_bytes!("../../assets/sounds/islamic/dhikr-04.m4a"),
    ];

    thread_local! {
        // AppKit stops a sound that is deallocated mid-play, so the one
        // playing is held until the next request replaces it.
        static PLAYING: RefCell<Option<Retained<NSSound>>> = const { RefCell::new(None) };
    }

    let (first_gap, second_gap) = gaps();
    let handle = app.clone();
    std::thread::spawn(move || {
        let play_one = |bytes: &'static [u8]| {
            let _ = handle.run_on_main_thread(|| {
                let data = NSData::with_bytes(bytes);
                let Some(sound) = NSSound::initWithData(NSSound::alloc(), &data) else {
                    return;
                };
                if sound.play() {
                    PLAYING.with(|playing| *playing.borrow_mut() = Some(sound));
                }
            });
        };
        play_one(BASMALLAH);
        wait(first_gap);
        play_one(TAHLIL);
        wait(second_gap);
        play_one(DHIKR[pick()]);
    });
}

#[cfg(target_os = "windows")]
pub(crate) fn play(_app: &tauri::AppHandle) {
    use windows::core::PCWSTR;
    use windows::Win32::Media::Audio::{PlaySoundW, SND_ASYNC, SND_MEMORY, SND_NODEFAULT};

    // IMA ADPCM, which the system's own codec decodes; the bytes are
    // static, so they outlive the asynchronous playback that reads them.
    const BASMALLAH: &[u8] = include_bytes!("../../assets/sounds/islamic/basmallah.wav");
    const TAHLIL: &[u8] = include_bytes!("../../assets/sounds/islamic/tahlil.wav");
    const DHIKR: [&[u8]; 3] = [
        include_bytes!("../../assets/sounds/islamic/dhikr-01.wav"),
        include_bytes!("../../assets/sounds/islamic/dhikr-03.wav"),
        include_bytes!("../../assets/sounds/islamic/dhikr-04.wav"),
    ];

    // One worker plays the sequence in order: a new PlaySoundW replaces the
    // one still sounding, so the sleeps are what keep the adhkar apart.
    std::thread::spawn(|| {
        // SAFETY: with SND_MEMORY the first argument is a pointer to a
        // complete WAV image in memory, valid for the life of the process.
        unsafe fn sound(bytes: &[u8]) {
            let _ = PlaySoundW(
                PCWSTR(bytes.as_ptr().cast()),
                None,
                SND_MEMORY | SND_ASYNC | SND_NODEFAULT,
            );
        }
        let (first_gap, second_gap) = gaps();
        unsafe { sound(BASMALLAH) };
        wait(first_gap);
        unsafe { sound(TAHLIL) };
        wait(second_gap);
        unsafe { sound(DHIKR[pick()]) };
    });
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub(crate) fn play(_app: &tauri::AppHandle) {}
