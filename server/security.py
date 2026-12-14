import os
import uuid
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from jwt.exceptions import InvalidTokenError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from database import get_db
import models

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 15))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", 7))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def hash_password(password: str) -> str:
    """ מקבלת סיסמה גלויה, מצפינה אותה באמצעות bcrypt ומחזירה את ה-Hash כמחרוזת """
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """ בודקת האם הסיסמה הגלויה שהוזנה תואמת לסיסמה המוצפנת שבמסד הנתונים """
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))


def create_access_token(data: dict) -> str:
    """
    מקבלת מילון נתונים (מזהה משתמש, שם ותפקיד) ומחזירה טוקן גישה (access) קצר-מועד.
    התפקיד (role) נכלל בטוקן כדי שהקליינט יוכל להציג/להסתיר כפתורים לפי הרשאות.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})

    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict) -> str:
    """ טוקן רענון (refresh) ארוך-מועד - משמש רק לקבלת טוקן גישה חדש בנתיב /refresh """
    to_encode = {"sub": data["sub"]}
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    # jti - מזהה ייחודי, כך שכל טוקן רענון שונה מקודמו (גם אם נוצר באותה שנייה)
    to_encode.update({"exp": expire, "type": "refresh", "jti": uuid.uuid4().hex})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_tokens_for_user(user: models.User) -> dict:
    """ יוצרת זוג טוקנים (גישה + רענון) עבור משתמש """
    claims = {"sub": str(user.id), "name": user.name, "role": user.role}
    return {
        "access_token": create_access_token(claims),
        "refresh_token": create_refresh_token(claims),
        "token_type": "bearer",
    }


def get_user_from_refresh_token(token: str, db: Session) -> models.User:
    """ מאמתת טוקן רענון ומחזירה את המשתמש; זורקת 401 אם הטוקן אינו תקין """
    refresh_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="טוקן הרענון שגוי או פג תוקף - יש להתחבר מחדש",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except InvalidTokenError:
        raise refresh_exception
    if payload.get("type") != "refresh" or payload.get("sub") is None:
        raise refresh_exception

    user = db.query(models.User).filter(models.User.id == int(payload["sub"])).first()
    if user is None or not user.is_active:
        raise refresh_exception
    return user


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="אימות נכשל: טוקן חסר, שגוי או פג תוקף",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str | None = payload.get("sub")
        # טוקן רענון אינו מתקבל כטוקן גישה
        if user_id is None or payload.get("type") != "access":
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if user is None or not user.is_active:
        raise credentials_exception

    return user