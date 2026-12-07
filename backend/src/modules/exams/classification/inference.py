import io
from pathlib import Path
from typing import Annotated

import numpy as np
import onnxruntime as ort
from fastapi import Depends, Request
from PIL import Image, ImageOps

from ..constants import CovidResult

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "best.onnx"

IMAGE_SIZE = (224, 224)
COVID_CLASS_INDEX = 0


def create_onnx_session(model_path: Path = MODEL_PATH) -> ort.InferenceSession:
    if not model_path.exists():
        raise FileNotFoundError(f"O Arquivo ONNX não foi encontrado em: {model_path}")

    return ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])


def get_onnx_session(request: Request) -> ort.InferenceSession:
    return request.app.state.onnx_session


OnnxSessionDep = Annotated[ort.InferenceSession, Depends(get_onnx_session)]


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

    image = ImageOps.fit(image, IMAGE_SIZE, method=Image.Resampling.BILINEAR)

    img_array = np.asarray(image, dtype=np.float32) / 255.0

    img_array = np.transpose(img_array, (2, 0, 1))

    img_tensor = np.expand_dims(img_array, axis=0)

    return img_tensor


def predict_covid(
    onnx_session: ort.InferenceSession, image_bytes: bytes
) -> tuple[CovidResult, float]:
    input_tensor = preprocess_image(image_bytes)

    input_name = onnx_session.get_inputs()[0].name
    outputs = onnx_session.run(None, {input_name: input_tensor})

    probs = outputs[0][0]

    predicted_index = int(np.argmax(probs))
    confidence = float(probs[predicted_index])

    result = (
        CovidResult.COVID
        if predicted_index == COVID_CLASS_INDEX
        else CovidResult.NON_COVID
    )

    return result, round(confidence, 4)
