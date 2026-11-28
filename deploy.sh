#!/bin/bash

# Hata durumunda script'in çalışmasını durdur
set -e

# gcloud CLI kurulu mu diye kontrol et
if ! command -v gcloud >/dev/null 2>&1; then
  echo "Hata: gcloud CLI kurulu değil. Lütfen Google Cloud SDK'yı kurun."
  exit 1
fi

# .env dosyası var mı diye kontrol et
if [ ! -f .env ]; then
  echo "Hata: .env dosyası bulunamadı."
  exit 1
fi

# .env dosyasını daha güvenli bir şekilde yükle (çok satırlı değişkenleri destekler)
set -o allexport
source .env
set +o allexport

# --- cloudbuild.yaml dosyasından alınan statik değerler ---
SERVICE_NAME="gen-lang-client-0797297919"
REGION="europe-west1"
# PROJE ID'Sİ ARTIK .env DOSYASINDAN ALINACAK
# PROJECT_ID="248687489986" # BU SATIR YANLIŞTI

# Gerekli değişkenlerin yüklendiğini kontrol et
if [ -z "$FIREBASE_PROJECT_ID" ] || [ -z "$DB_HOST" ] || [ -z "$DB_USER" ] || [ -z "$DB_PASS" ] || [ -z "$DB_NAME" ]; then
    echo "Hata: .env dosyasındaki gerekli değişkenlerden (FIREBASE_PROJECT_ID, DB_HOST, DB_USER, DB_PASS, DB_NAME) biri veya birkaçı eksik."
    exit 1
fi

echo "-------------------------------------------------"
echo "Servis Adı: $SERVICE_NAME"
echo "Proje ID: $FIREBASE_PROJECT_ID"
echo "Bölge: $REGION"
echo "Veritabanı Kullanıcısı: $DB_USER"
echo "-------------------------------------------------"
echo ""
echo "Dağıtım başlatılıyor..."

# gcloud run deploy komutunu doğru Proje ID'si ile çalıştır
gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --region "$REGION" \
  --project "$FIREBASE_PROJECT_ID" \
  --set-env-vars="DB_TYPE=${DB_TYPE:-postgres},DB_HOST=$DB_HOST,DB_PORT=${DB_PORT:-3306},DB_USER=$DB_USER,DB_NAME=$DB_NAME,DB_PASS=$DB_PASS,JWT_SECRET=$JWT_SECRET,JWT_EXPIRE=$JWT_EXPIRE,GEMINI_API_KEY=$GEMINI_API_KEY,GEMINI_MODEL=$GEMINI_MODEL,FIREBASE_PROJECT_ID=$FIREBASE_PROJECT_ID,FIREBASE_PRIVATE_KEY_ID=$FIREBASE_PRIVATE_KEY_ID,FIREBASE_PRIVATE_KEY=$FIREBASE_PRIVATE_KEY,FIREBASE_CLIENT_EMAIL=$FIREBASE_CLIENT_EMAIL,FIREBASE_CLIENT_ID=$FIREBASE_CLIENT_ID,FIREBASE_AUTH_URI=$FIREBASE_AUTH_URI,FIREBASE_TOKEN_URI=$FIREBASE_TOKEN_URI,FIREBASE_AUTH_PROVIDER_X509_CERT_URL=$FIREBASE_AUTH_PROVIDER_X509_CERT_URL,FIREBASE_CLIENT_X509_CERT_URL=$FIREBASE_CLIENT_X509_CERT_URL,FIREBASE_UNIVERSE_DOMAIN=$FIREBASE_UNIVERSE_DOMAIN,PORT=${PORT:-3000}" \
  --allow-unauthenticated

echo ""
echo "🚀 Dağıtım komutu başarıyla çalıştırıldı."
