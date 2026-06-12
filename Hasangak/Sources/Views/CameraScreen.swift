import SwiftUI
import AVFoundation

/// AVCaptureSession 카메라 + 셔터 → Vision OCR. 시뮬레이터에선 샘플 텍스트 폴백.
struct CameraScreen: View {
    @EnvironmentObject var router: Router
    @StateObject private var camera = CameraModel()

    var body: some View {
        Group {
            switch camera.authorization {
            case .authorized:
                cameraUI
            case .notDetermined:
                Palette.gray900.ignoresSafeArea()
            default:
                permissionDenied
            }
        }
        .task { await camera.configure() }
        .onDisappear { camera.stop() }
    }

    private var cameraUI: some View {
        VStack(spacing: 0) {
            HStack {
                Text("표지판 촬영").font(.signpost(11)).tracking(1.5).foregroundColor(Palette.white)
                Spacer()
                Button("취소") { router.back() }
                    .font(.signpost(11)).tracking(1.5).foregroundColor(Palette.gray300)
            }
            .padding(.horizontal, Spacing.lg).padding(.bottom, Spacing.md)

            ZStack {
                if camera.hasDevice {
                    CameraPreview(session: camera.session)
                } else {
                    Palette.gray800
                    Text("시뮬레이터\n카메라 없음")
                        .font(.signpost(14)).foregroundColor(Palette.gray300)
                        .multilineTextAlignment(.center)
                }
                cornerFrame
                VStack {
                    Spacer()
                    Text("해발 표지가\n프레임 안에")
                        .font(.signpost(14)).foregroundColor(Palette.white)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 12).padding(.vertical, 8)
                        .background(Color.black.opacity(0.5))
                        .padding(.bottom, 16)
                }
            }
            .overlay(Rectangle().strokeBorder(Palette.orange, lineWidth: 3))
            .padding(.horizontal, Spacing.lg)

            Button(action: shoot) {
                Circle().fill(Palette.white)
                    .frame(width: 60, height: 60)
                    .padding(8)
                    .overlay(Circle().strokeBorder(Palette.orange, lineWidth: 4))
            }
            .padding(.top, 20)
            Text(camera.hasDevice ? "탭하여 촬영" : "탭하여 샘플 인식")
                .font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.gray300).padding(.top, 12)
        }
        .padding(.top, 56).padding(.bottom, 32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Palette.gray900.ignoresSafeArea())
    }

    private var cornerFrame: some View {
        GeometryReader { _ in EmptyView() }  // 코너 장식 생략(테두리로 대체)
    }

    private var permissionDenied: some View {
        ZStack {
            Palette.gray900.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 16) {
                Text("카메라 권한 필요").font(.signpost(24, weight: .heavy)).foregroundColor(Palette.white)
                Text("표지판 자동 인식을 위해 카메라 접근이 필요합니다.\n사진은 폰을 떠나지 않습니다.")
                    .font(.signpost(14)).foregroundColor(Palette.gray300)
                AppButton(label: "직접 입력", variant: .orange) {
                    router.replaceTop(.manualAltitude(initial: nil))
                }
                AppButton(label: "취소", variant: .invert) { router.back() }
            }
            .padding(24)
        }
    }

    private func shoot() {
        Haptics.impact(.heavy)
        camera.capture { image in
            let text: String
            if let cg = image?.cgImage {
                TextRecognizer.recognize(cgImage: cg) { recognized in
                    finish(text: recognized.isEmpty ? AltitudeOCR.sampleTexts.randomElement()! : recognized, image: image)
                }
                return
            }
            text = AltitudeOCR.sampleTexts.randomElement()!
            finish(text: text, image: image)
        }
    }

    private func finish(text: String, image: UIImage?) {
        let result = AltitudeOCR.extractAltitude(text)
        router.pendingOcr = PendingOcr(result: OcrResult(altitude: result.altitude, raw: text,
                                                         confidence: result.confidence, reasons: result.reasons),
                                       image: image)
        router.replaceTop(.confirmOcr)
    }
}

@MainActor
final class CameraModel: ObservableObject {
    @Published var authorization: AVAuthorizationStatus = .notDetermined
    let session = AVCaptureSession()
    private let output = AVCapturePhotoOutput()
    private var captureDelegate: PhotoCaptureDelegate?
    var hasDevice: Bool { AVCaptureDevice.default(for: .video) != nil }

    func configure() async {
        authorization = AVCaptureDevice.authorizationStatus(for: .video)
        if authorization == .notDetermined {
            let granted = await AVCaptureDevice.requestAccess(for: .video)
            authorization = granted ? .authorized : .denied
        }
        guard authorization == .authorized, hasDevice else { return }
        guard let device = AVCaptureDevice.default(for: .video),
              let input = try? AVCaptureDeviceInput(device: device) else { return }

        session.beginConfiguration()
        if session.canAddInput(input) { session.addInput(input) }
        if session.canAddOutput(output) { session.addOutput(output) }
        session.commitConfiguration()

        Task.detached { [session] in session.startRunning() }
    }

    func capture(completion: @escaping (UIImage?) -> Void) {
        guard authorization == .authorized, hasDevice, session.isRunning else {
            completion(nil); return
        }
        let delegate = PhotoCaptureDelegate { [weak self] image in
            completion(image)
            self?.captureDelegate = nil
        }
        captureDelegate = delegate
        output.capturePhoto(with: AVCapturePhotoSettings(), delegate: delegate)
    }

    func stop() {
        if session.isRunning { session.stopRunning() }
    }
}

private final class PhotoCaptureDelegate: NSObject, AVCapturePhotoCaptureDelegate {
    let onImage: (UIImage?) -> Void
    init(onImage: @escaping (UIImage?) -> Void) { self.onImage = onImage }

    func photoOutput(_ output: AVCapturePhotoOutput,
                     didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
        let image = photo.fileDataRepresentation().flatMap { UIImage(data: $0) }
        DispatchQueue.main.async { self.onImage(image) }
    }
}

struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession

    func makeUIView(context: Context) -> PreviewUIView {
        let v = PreviewUIView()
        v.videoLayer.session = session
        v.videoLayer.videoGravity = .resizeAspectFill
        return v
    }
    func updateUIView(_ uiView: PreviewUIView, context: Context) {}

    final class PreviewUIView: UIView {
        override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
        var videoLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
    }
}
