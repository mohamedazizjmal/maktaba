from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    OPEN_LIBRARY_BASE_URL: str = "https://openlibrary.org"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    # Used when the main model has reached its daily or minute limit
    GROQ_FALLBACK_MODEL: str = "openai/gpt-oss-20b"

    class Config:
        env_file = ".env"

settings = Settings()
