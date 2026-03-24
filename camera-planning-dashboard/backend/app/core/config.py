from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Camera Planning Dashboard API"
    app_env: str = "development"
    debug: bool = True
    database_url: str = "postgresql+psycopg://postgres:postgres@db:5432/camera_planning"
    cors_origins: list[str] = ["http://localhost:3000"]
    default_center_lat: float = 41.8080
    default_center_lon: float = -72.2495
    default_zoom: float = 14.8

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )


settings = Settings()
