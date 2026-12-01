from pathlib import Path
from uuid import uuid4
from fastapi import HTTPException, UploadFile, status

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024


def read_valid_image(file: UploadFile) -> tuple[bytes, str]:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato inválido. Envie apenas JPG ou PNG",
        )

    content = file.file.read()
    if not content or len(content) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Imagem vazia ou maior que 10 MB.",
        )
    return content, ext


def save_bytes(content: bytes, ext: str, subfolder: str) -> str:
    folder = Path("uploads") / subfolder
    folder.mkdir(parents=True, exist_ok=True)

    file_path = folder / f"{uuid4()}{ext}"
    file_path.write_bytes(content)

    return file_path.as_posix()


def save_image(file: UploadFile, subfolder: str) -> str:
    content, ext = read_valid_image(file)
    return save_bytes(content, ext, subfolder)


def delete_image(image_path: str | None) -> None:
    if image_path:
        Path(image_path).unlink(missing_ok=True)
