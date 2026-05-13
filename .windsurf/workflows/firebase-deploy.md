---
description: Deploy Tuleh app to Firebase Hosting
---

# Firebase Hosting Deployment Guide

## Prerequisites
- Firebase CLI installed (`npm install -g firebase-tools`)
- Firebase account (firebase.google.com)
- Project created in Firebase Console

## Step 1: Login to Firebase

```bash
firebase login
```

## Step 2: Initialize Firebase (First Time Only)

```bash
firebase init hosting
```

Select:
- **Project**: Pilih project Firebase Anda (atau create new)
- **Public directory**: `dist` (Vite build output)
- **Configure as single-page app**: **Yes**
- **Set up automatic builds**: No (manual deploy)

## Step 3: Build & Deploy

### Option A: Using npm script
```bash
npm run deploy
```

### Option B: Manual steps
```bash
npm run build
firebase deploy --only hosting
```

## Configuration Files

### firebase.json (sudah dibuat)
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### .firebaserc (auto-generated)
```json
{
  "projects": {
    "default": "your-project-id"
  }
}
```

## Environment Variables

Pastikan `.env` sudah terkonfigurasi dengan Supabase credentials sebelum build:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

## Troubleshooting

### Error: "dist folder not found"
- Pastikan sudah run `npm run build`
- Check `dist/` folder exists

### Error: "Firebase project not initialized"
- Run `firebase init hosting` terlebih dahulu
- atau run `firebase use --add` untuk select project

### Error: "Permission denied"
- Pastikan Anda adalah owner/collaborator di Firebase project
- Run `firebase login` ulang

## Post-Deployment

Setelah deploy berhasil, Firebase akan output URL:
- **Default**: `https://your-project-id.web.app`
- **Custom domain** (jika sudah setup): `https://yourdomain.com`
