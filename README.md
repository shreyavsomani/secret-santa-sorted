# 🎁 Secret Santa, Sorted

**Give a little joy. Keep the surprise.**

Secret Santa, Sorted is a festive gift-exchange web application that helps friends organise Secret Santa exchanges, even when they are in different locations.

## 🎄 Problem Statement

Organising Secret Santa among friends can become confusing. Organisers need to manage participants, collect gift preferences, handle exclusions and assign recipients fairly while keeping the results secret.

Secret Santa, Sorted brings these activities together in one simple application.

## ✨ Features

- Create a Secret Santa exchange.
- Generate a unique invitation code.
- Join an exchange using the code.
- Set a gift budget.
- Add personal gift wishlist items.
- Add participant exclusions.
- View joined participants through the organiser dashboard.
- Automatically generate Secret Santa assignments.
- Privately reveal each participant's recipient.
- Preserve participant wishlists and exclusions after refreshing.

## 🛠️ Technologies Used

- React – Frontend
- Vite – Development environment
- Node.js – Backend runtime
- Express.js – Backend API
- AWS DynamoDB Local – Local database development
- AWS SDK for JavaScript – Database integration

## ☁️ AWS Integration

The application integrates with Amazon DynamoDB Local through the AWS SDK for JavaScript. Exchange information, participant details, wishlists, exclusions and assignments are stored in the database.

**Note:** The current implementation uses DynamoDB Local rather than a deployed AWS cloud database.

## 🚀 Running the Project

### Prerequisites
- Node.js
- Java
- DynamoDB Local

### Start DynamoDB Local

```bash
java -Djava.library.path=./DynamoDBLocal_lib -jar DynamoDBLocal.jar -sharedDb
```

### Start the backend

```bash
node server/server.js
```

### Start the frontend

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## 🎅 How It Works

1. An organiser creates an exchange and shares its invitation code.
2. Participants join using the code.
3. Participants add gift wishlist items and exclusions.
4. The organiser generates Secret Santa matches.
5. Participants privately reveal their assigned recipients.

## 👩‍💻 Project

Built independently as part of Winter Hacks 2026.

**GitHub:** https://github.com/shreyavsomani/secret-santa-sorted