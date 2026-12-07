import Capacitor
import Foundation
import UIKit
import Vision

/// Reads the text of a photographed workout plan with Apple Vision, on device.
/// It only returns the recognised text and where it sits on the page:
/// turning it into days and exercises happens in the web app (`src/core/scan.ts`).
@objc(WorkoutScanPlugin)
public class WorkoutScanPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WorkoutScanPlugin"
    public let jsName = "WorkoutScan"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise),
    ]

    @objc func recognize(_ call: CAPPluginCall) {
        guard let base64 = call.getString("image"),
              let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data)?.cgImage
        else {
            call.reject("Immagine non leggibile.")
            return
        }
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.recognitionLanguages = ["it-IT", "en-US"]
        request.usesLanguageCorrection = true
        // Gym shorthand that language correction would otherwise "fix".
        request.customWords = ["rec", "recupero", "serie", "ripetizioni", "rip", "reps", "set", "sets", "x"]

        // The web app redraws the photo upright before sending it, so no orientation is needed.
        let handler = VNImageRequestHandler(cgImage: image, orientation: .up, options: [:])
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                try handler.perform([request])
            } catch {
                call.reject("Lettura del testo non riuscita.", nil, error)
                return
            }
            let lines: [[String: Any]] = (request.results ?? []).compactMap { observation in
                guard let best = observation.topCandidates(1).first else { return nil }
                // Vision's origin is bottom-left; the web side expects top-left.
                let box = observation.boundingBox
                return [
                    "text": best.string,
                    "confidence": Double(best.confidence),
                    "x": Double(box.minX),
                    "y": Double(1 - box.maxY),
                    "width": Double(box.width),
                    "height": Double(box.height),
                ]
            }
            call.resolve(["lines": lines])
        }
    }
}
