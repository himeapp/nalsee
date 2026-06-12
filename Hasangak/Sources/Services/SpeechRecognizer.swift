import Foundation
import Speech
import AVFoundation

/// 온디바이스 한국어 음성 인식 — 고도 숫자 받아쓰기.
@MainActor
final class SpeechRecognizer: ObservableObject {
    enum Phase: Equatable { case idle, listening, done, denied }

    @Published var phase: Phase = .idle
    @Published var transcript: String = ""
    @Published var recognizedNumber: Int?

    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "ko-KR"))
    private let audioEngine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?

    func start() {
        SFSpeechRecognizer.requestAuthorization { [weak self] auth in
            Task { @MainActor in
                guard let self else { return }
                guard auth == .authorized else { self.phase = .denied; return }
                self.beginSession()
            }
        }
    }

    private func beginSession() {
        guard let recognizer, recognizer.isAvailable else { phase = .denied; return }
        transcript = ""
        recognizedNumber = nil

        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
        } catch {
            phase = .denied
            return
        }

        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        req.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
        request = req

        let input = audioEngine.inputNode
        let format = input.outputFormat(forBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            self?.request?.append(buffer)
        }
        audioEngine.prepare()
        do {
            try audioEngine.start()
        } catch {
            phase = .denied
            return
        }
        phase = .listening

        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            Task { @MainActor in
                guard let self else { return }
                if let result {
                    self.transcript = result.bestTranscription.formattedString
                    if let n = KoreanNumber.parse(self.transcript) {
                        self.recognizedNumber = n
                    }
                }
                if error != nil || (result?.isFinal ?? false) {
                    self.finish()
                }
            }
        }
    }

    func stop() {
        finish()
    }

    private func finish() {
        audioEngine.stop()
        audioEngine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
        if phase == .listening { phase = .done }
    }
}

/// 한국어/아라비아 숫자 혼합 발화에서 정수 추출 ("팔백오십삼", "850" 등).
enum KoreanNumber {
    private static let digits: [Character: Int] = [
        "영": 0, "공": 0, "일": 1, "이": 2, "삼": 3, "사": 4,
        "오": 5, "육": 6, "륙": 6, "칠": 7, "팔": 8, "구": 9,
    ]
    private static let units: [Character: Int] = ["십": 10, "백": 100, "천": 1000]

    static func parse(_ text: String) -> Int? {
        let cleaned = text.replacingOccurrences(of: " ", with: "")
        // 아라비아 숫자가 있으면 우선 사용
        let arabic = cleaned.filter { $0.isNumber }
        if !arabic.isEmpty, let n = Int(arabic) { return n }

        var total = 0
        var current = 0
        var matched = false
        for ch in cleaned {
            if let d = digits[ch] {
                current = d
                matched = true
            } else if let u = units[ch] {
                matched = true
                total += (current == 0 ? 1 : current) * u
                current = 0
            }
        }
        total += current
        return matched && total > 0 ? total : nil
    }
}
