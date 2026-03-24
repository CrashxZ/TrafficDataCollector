from fastapi import Depends
from sqlalchemy.orm import Session

from app.db import get_db


DbDep = Session = Depends(get_db)
