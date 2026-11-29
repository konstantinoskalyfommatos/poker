"""Contains the class to manage logs."""

import logging
import os
from datetime import datetime
from logging.handlers import RotatingFileHandler

import colorlog

from lib.config import LOG_TIMEZONE, LOGS_FILEPATH, SAVE_LOGS


class TimezoneFormatter(logging.Formatter):
    """Format log times in LOG_TIMEZONE, including the UTC offset."""

    def formatTime(self, record: logging.LogRecord, datefmt: str | None = None) -> str:
        log_time = datetime.fromtimestamp(record.created, LOG_TIMEZONE)
        return log_time.strftime(datefmt or Logger.LOG_DATE_FORMAT)


class ColouredTimezoneFormatter(colorlog.ColoredFormatter, TimezoneFormatter):
    """Colourised log lines with times in LOG_TIMEZONE."""


class Logger:
    """Class to log messages with colors and manage the logs in general."""

    LOG_FORMAT = "%(asctime)s - %(levelname)s - %(name)s - %(message)s"
    LOG_DATE_FORMAT = "%Y-%m-%d %H:%M:%S %z"
    COLOURED_LOG_FORMAT = f"%(log_color)s{LOG_FORMAT}"
    LOG_COLORS = {
        "DEBUG": "white",
        "INFO": "blue",
        "WARNING": "yellow",
        "ERROR": "red",
        "CRITICAL": "magenta",
    }

    # Shared across every Logger instance in the process: they all write to the
    # same LOGS_FILEPATH, so a single handler keeps rotation consistent
    # (several handlers on one file would race each other when rolling over).
    _file_handler: RotatingFileHandler | None = None

    @classmethod
    def _get_file_handler(cls, logs_filepath: str) -> RotatingFileHandler:
        """Return the process-wide RotatingFileHandler, creating it on first use."""
        if cls._file_handler is None:
            log_dir = os.path.dirname(logs_filepath)
            os.makedirs(log_dir, exist_ok=True)
            file_handler = RotatingFileHandler(
                filename=logs_filepath,
                mode="a",
                maxBytes=15000000,
                backupCount=5,
            )
            file_handler.setFormatter(
                TimezoneFormatter(cls.LOG_FORMAT, datefmt=cls.LOG_DATE_FORMAT)
            )
            cls._file_handler = file_handler
        return cls._file_handler

    def __init__(
        self,
        name: str,
        save_logs: bool = SAVE_LOGS,
        logs_filepath: str = LOGS_FILEPATH,
    ) -> None:
        self.logger = logging.getLogger(name)
        self.logger.setLevel(logging.INFO)

        # Skip handler setup if this logger is already configured (e.g. the
        # module gets re-imported under uvicorn --reload) to avoid duplicates.
        if self.logger.handlers:
            return

        console_handler = colorlog.StreamHandler()
        console_handler.setFormatter(
            ColouredTimezoneFormatter(
                self.COLOURED_LOG_FORMAT,
                log_colors=self.LOG_COLORS,
                datefmt=self.LOG_DATE_FORMAT,
            )
        )
        self.logger.addHandler(console_handler)

        if save_logs:
            self.logger.addHandler(self._get_file_handler(logs_filepath))

    def info(self, message: str) -> None:
        """Log an informational message."""
        self.logger.info(message)

    def warning(self, message: str) -> None:
        """Log a warning message."""
        self.logger.warning(message)

    def error(self, message: str) -> None:
        """Log an error message."""
        self.logger.error(message)
