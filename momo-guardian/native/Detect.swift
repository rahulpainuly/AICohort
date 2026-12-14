import Vision

// Use CPU-backed pixels so detection works without a GPU or a camera.
func detect(_ data: Data) throws -> [[String: Double]] {
    guard let source = CGImageSourceCreateWithData(data as CFData, nil),
          let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
          let w = props[kCGImagePropertyPixelWidth] as? Int,
          let h = props[kCGImagePropertyPixelHeight] as? Int,
          w > 0, h > 0, w <= 640, h <= 640,
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
    else { throw CocoaError(.fileReadCorruptFile) }
    var pixel: CVPixelBuffer?
    guard CVPixelBufferCreate(nil, w, h, kCVPixelFormatType_32BGRA, nil, &pixel) == 0,
          let buffer = pixel else { throw CocoaError(.fileReadUnknown) }
    CVPixelBufferLockBaseAddress(buffer, [])
    let context = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: w, height: h,
        bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
    context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
    CVPixelBufferUnlockBaseAddress(buffer, [])
    guard context != nil else { throw CocoaError(.fileReadUnknown) }
    let request = VNRecognizeAnimalsRequest()
    request.usesCPUOnly = true
    try VNImageRequestHandler(cvPixelBuffer: buffer).perform([request])
    return (request.results ?? []).compactMap { object in
        guard let label = object.labels.first, label.identifier.lowercased() == "dog",
              label.confidence >= 0.55 else { return nil }
        let box = object.boundingBox
        return ["x": Double(box.midX), "y": Double(box.midY), "score": Double(label.confidence)]
    }
}

do {
    let frames = try JSONDecoder().decode([Data].self, from: FileHandle.standardInput.readDataToEndOfFile())
    let observations = try frames.map(detect)
    FileHandle.standardOutput.write(try JSONEncoder().encode(observations))
} catch {
    fputs("Could not analyze frames: \(error)\n", stderr)
    exit(1)
}
