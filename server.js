// server.js
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mock Database for 20 Children's Apparel Products
const products = [
    { id: 1, name: "Floral Summer Frock", category: "frocks", price: 1200, rating: 4.8, img: "frock1.jpg" },
    { id: 2, name: "Classic Denim Shirt", category: "shirts", price: 1500, rating: 4.5, img: "shirt1.jpg" },
    { id: 3, name: "Pastel Cotton Onesie", category: "baby-dress", price: 850, rating: 4.9, img: "baby1.jpg" },
    { id: 4, name: "Striped Casual Tee", category: "tshirts", price: 650, rating: 4.3, img: "tee1.jpg" },
    { id: 5, name: "Princess Tutu Dress", category: "frocks", price: 2200, rating: 5.0, img: "frock2.jpg" },
    { id: 6, name: "Linen Button-Up", category: "shirts", price: 1600, rating: 4.6, img: "shirt2.jpg" },
    { id: 7, name: "Organic Knit Romper", category: "baby-dress", price: 1100, rating: 4.7, img: "baby2.jpg" },
    { id: 8, name: "Graphic Urban Tee", category: "tshirts", price: 700, rating: 4.4, img: "tee2.jpg" },
    { id: 9, name: "Vintage Lace Frock", category: "frocks", price: 1950, rating: 4.8, img: "frock3.jpg" },
    { id: 10, name: "Plaid Flannel Shirt", category: "shirts", price: 1400, rating: 4.2, img: "shirt3.jpg" },
    { id: 11, name: "Cozy Fleece Sleepsuit", category: "baby-dress", price: 1350, rating: 4.9, img: "baby3.jpg" },
    { id: 12, name: "Minimalist Pocket Tee", category: "tshirts", price: 600, rating: 4.1, img: "tee3.jpg" },
    { id: 13, name: "Boho Tiered Frock", category: "frocks", price: 1750, rating: 4.6, img: "frock4.jpg" },
    { id: 14, name: "Oxford Formal Shirt", category: "shirts", price: 1800, rating: 4.7, img: "shirt4.jpg" },
    { id: 15, name: "Soft Muslin Swaddle Set", category: "baby-dress", price: 950, rating: 4.8, img: "baby4.jpg" },
    { id: 16, name: "Tie-Dye Vibrant Tee", category: "tshirts", price: 750, rating: 4.5, img: "tee4.jpg" },
    { id: 17, name: "Polka Dot Party Frock", category: "frocks", price: 2100, rating: 4.9, img: "frock5.jpg" },
    { id: 18, name: "Hawaiian Resort Shirt", category: "shirts", price: 1300, rating: 4.4, img: "shirt5.jpg" },
    { id: 19, name: "Newborn Velvet Overalls", category: "baby-dress", price: 1650, rating: 4.9, img: "baby5.jpg" },
    { id: 20, name: "Active Sport Jersey", category: "tshirts", price: 800, rating: 4.6, img: "tee5.jpg" }
];

// Staff Database
const staffs = [
    { id: 1, name: "Alex Mercer", role: "Store Manager", image: "staff1.jpg" },
    { id: 2, name: "Sarah Jenkins", role: "Lead Stylist", image: "staff2.jpg" },
    { id: 3, name: "David Koom", role: "Customer Support", image: "staff3.jpg" }
];

// API Endpoints
app.get('/api/products', (req, res) => res.json(products));
app.get('/api/staffs', (req, res) => res.json(staffs));

app.post('/api/checkout', (req, res) => {
    const { items, paymentMethod } = req.body;
    if (!items || items.length === 0) {
        return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    // Simulate gateway success
    res.json({ success: true, transactionId: `TXN-${Math.floor(Math.random() * 900000) + 100000}` });
});

app.listen(PORT, () => console.log(`Server running smoothly on port ${PORT}`));