# Task 4: E-Commerce Product Catalog & Shopping Cart

**Live:** https://yr-e-store.vercel.app

A responsive e-commerce product catalog and shopping cart built with HTML5, CSS Grid, and vanilla JavaScript (ES6+).

## Features

- Fetches products from `https://fakestoreapi.com/products` using `async/await` and `try/catch`
- Search by title and filter by category (`All`, `Electronics`, `Jewelry`, `Clothing`)
- Product cards with image (`object-fit: contain`), title, price, rating, review count, category badge, and `Top rated` badge (4.5+)
- Slide-out shopping cart drawer with `localStorage` persistence, quantity limits (1–99), and integer-paise calculations for INR prices (`$1 = ₹93`), demo GST (18%), shipping (₹99, free at ₹999+), and total
- Simulated checkout modal with name/address validation and order confirmation
- Dark/light theme toggle persisted in `localStorage` with system preference fallback

## Tech Used

- HTML5
- CSS Grid & Flexbox
- Vanilla JavaScript (ES6+)
- Fake Store API

## Run Locally

Open `index.html` directly in a browser, or serve `task-4-store/` with any static server.
