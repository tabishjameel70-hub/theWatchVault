const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const Admin = require('./models/Admin');
const Product = require('./models/product');
const connectToDB = require('../config/db');
const jwt = require('jsonwebtoken');
const app = express();
const Cart = require('./models/Cart');
const Order = require('./models/checkout');
const bcrypt = require('bcrypt');
const userModel = require('./models/user');
const cookieParser = require('cookie-parser');
const emailService = require('./services/email');
const cors = require('cors');
const corsOptions = {
    origin: [
        process.env.FRONTEND_URL?.replace(/\/$/, ''),
        'https://www.theanaswatch.shop',
        'https://theanaswatch.shop',
        'https://the-watch-vault-9rkj.vercel.app',
        'http://localhost:5173',
    ].filter(Boolean),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'session-id'],
};
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(async (req, res, next) => {
    try {
        await connectToDB();
        next();
    } catch (error) {
        console.error('Database connection failed:', error);
        return res.status(503).json({
            success: false,
            message: 'Database connection unavailable'
        });
    }
});
app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.post('/api/admin/login', async (req, res) => {
    const email = req.body.email ? req.body.email.trim() : "";
    const password = req.body.password ? req.body.password.trim() : "";
    try {
        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(404).json({ success: false, message: 'Invalid credentials.' });
        }
        if (!admin.isActive) {
            return res.status(403).json({ success: false, message: 'Account disabled.' });
        }
        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials.' });
        }
        const token = jwt.sign(
            { id: admin._id, role: admin.role },
            process.env.MONGO_JWT,
            { expiresIn: '12h' }
        );
        res.cookie('superAdminToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
        });
        return res.status(200).json({
            success: true,
            message: 'Login successful!',
            token
        });
    } catch (error) {
        console.error("SERVER ERROR:", error);
        return res.status(500).json({ success: false, message: 'Server error.' });
    }
});

app.get('/api/signup', (req, res) => {
    res.send('sigin');
});

app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const existingUser = await userModel.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered.'
            });
        }
        const hash = await bcrypt.hash(password, 10);
        const createUser = await userModel.create({
            name,
            email,
            password: hash
        });
        const token = jwt.sign({ email, id: createUser._id }, process.env.MONGO_JWT);
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
        });
        emailService.sendRegistrationEmail(createUser.email, createUser.name)
            .catch((err) => console.error('Registration email failed:', err));
        return res.status(201).json({
            success: true,
            message: 'Signup successful!',
            token
        });
    } catch (error) {
        console.error("SERVER ERROR:", error);
        return res.status(500).json({
            success: false,
            message: 'Server error.',
            error: process.env.NODE_ENV !== 'production' ? error.message : undefined
        });
    }
});

// Product listing
app.get('/api/admin/products', async (req, res) => {
    try {
        const products = await Product.find({}).sort({ _id: -1 });
        return res.status(200).json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch products'
        });
    }
});

// Create Product (receives Cloudinary URLs directly as JSON)
app.post('/api/admin/productlisting', isAdmin, async (req, res) => {
    try {
        const {
            productName,
            category,
            price,
            description,
            stockQuantity,
            productImages
        } = req.body;

        const mediaUrls = Array.isArray(productImages)  ? productImages.map((url) => String(url).trim()).filter(Boolean)
            : [];

        if (!productName?.trim() || !category?.trim() || !price || !description?.trim() || mediaUrls.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'productName, category, price, description, and at least one product image are required.'
            });
        }

        const parsedPrice = Number(price);
        const parsedStock = stockQuantity !== undefined && stockQuantity !== '' ? Number(stockQuantity) : 0;

        if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Price must be a valid positive number.'
            });
        }
        if (Number.isNaN(parsedStock) || parsedStock < 0) {
            return res.status(400).json({
                success: false,
                message: 'Stock quantity must be 0 or greater.'
            });
        }

        // Ensure an image is always index 0 so homepage cards never render a video URL as an <img>
        const sortedMedia = [
            ...mediaUrls.filter((url) => !url.match(/\.(mp4|webm|mov|ogg)(\?.*)?$/i)),
            ...mediaUrls.filter((url) => url.match(/\.(mp4|webm|mov|ogg)(\?.*)?$/i))
        ];

        const createProduct = await Product.create({
            productName: productName.trim(),
            category: category.trim(),
            price: parsedPrice,
            description: description.trim(),
            stockQuantity: parsedStock,
            productImages: sortedMedia
        });

        return res.status(201).json({
            success: true,
            data: createProduct,
            message: 'Product created successfully'
        });
    } catch (err) {
        console.error('Error creating product:', err);
        const statusCode = err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500;
        return res.status(statusCode).json({
            success: false,
            message: 'Failed to create product',
            error: err.message
        });
    }
});

app.get('/api/admin/products/:id', isAdmin, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }
        res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// Update Product (receives Cloudinary URLs directly as JSON when new media is uploaded)
app.put('/api/admin/products/:id', isAdmin, async (req, res) => {
    try {
        const admin = await Admin.findOne({ email: req.admin.email });
        if (!admin) {
            return res.status(401).json({ success: false, message: "Admin not found or unauthorized" });
        }

        const updatedData = {
            productName: req.body.productName || req.body.name,
            description: req.body.description,
            price: req.body.price,
            stockQuantity: req.body.stockQuantity ?? req.body.stock,
            category: req.body.category,
            status: 'updated'
        };

        if (Array.isArray(req.body.productImages) && req.body.productImages.length > 0) {
            const mediaUrls = req.body.productImages.map((url) => String(url).trim()).filter(Boolean);
            updatedData.productImages = [
                ...mediaUrls.filter((url) => !url.match(/\.(mp4|webm|mov|ogg)(\?.*)?$/i)),
                ...mediaUrls.filter((url) => url.match(/\.(mp4|webm|mov|ogg)(\?.*)?$/i))
            ];
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            updatedData,
            { new: true, runValidators: true }
        );

        if (!updatedProduct) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        res.status(200).json({ success: true, data: updatedProduct });
    } catch (error) {
        console.error("Update Product Error:", error);
        res.status(500).json({ success: false, message: "Server error while updating product" });
    }
});

app.get('/api/product-details/:id', async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
        return res.status(201).json({
            success: false, message: "Product not found"
        });
    }
    res.status(200).json({
        succes: true,
        data: product
    });
});

app.get('/api/cart-product', async (req, res) => {
    try {
        const sessionId = req.headers['session-id'];
        const cart = await Cart.findOne({ sessionId }).populate('items.productId');
        return res.status(200).json({
            success: true,
            data: cart ? cart.items : []
        });
    } catch (error) {
        console.error("Error fetching cart:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch cart" });
    }
});

app.post('/api/cart-product/:id', async (req, res) => {
    try {
        const productId = req.params.id;
        const sessionId = req.headers['session-id'];
        const delta = Number(req.body.quantity ?? 1); // Default to +1 if omitted

        if (!sessionId) {
            return res.status(400).json({ success: false, message: "Session ID missing" });
        }
        if (Number.isNaN(delta) || delta === 0) {
            return res.status(400).json({ success: false, message: "Invalid quantity change" });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        let cart = await Cart.findOne({ sessionId });
        if (!cart) {
            cart = new Cart({ sessionId, items: [] });
        }

        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);
        const currentQuantityInCart = itemIndex > -1 ? cart.items[itemIndex].quantity : 0;
        const requestedQuantity = currentQuantityInCart + delta;

        // Only block out-of-stock when increasing quantity
        if (delta > 0 && (product.stockQuantity <= 0 || requestedQuantity > product.stockQuantity)) {
            return res.status(400).json({
                success: false,
                message: `You cannot add more. Only ${product.stockQuantity} left in stock.`
            });
        }

        if (requestedQuantity < 1) {
            // Remove item if quantity drops below 1, or return 400 if you prefer explicit delete
            if (itemIndex > -1) {
                cart.items.splice(itemIndex, 1);
            }
        } else if (itemIndex > -1) {
            cart.items[itemIndex].quantity = requestedQuantity;
        } else {
            cart.items.push({ productId, quantity: requestedQuantity });
        }

        await cart.save();
        res.status(200).json({ success: true, message: "Cart updated" });
    } catch (error) {
        console.error("SERVER ERROR:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.delete('/api/cart-product/:id', async (req, res) => {
    try {
        const productId = req.params.id;
        const sessionId = req.headers['session-id'];

        if (!sessionId) {
            return res.status(400).json({ message: "Session ID missing" });
        }

        const cart = await Cart.findOne({ sessionId });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        cart.items = cart.items.filter(item => item.productId.toString() !== productId);
        await cart.save();

        res.status(200).json({ success: true, message: "Item removed successfully" });
    } catch (error) {
        console.error("Error deleting cart item:", error);
        res.status(500).json({ message: "Server error while removing item" });
    }
});

app.get('/api/check-out', async (req, res) => {
    try {
        const sessionId = req.headers['session-id'];
        const cart = await Cart.findOne({ sessionId }).populate('items.productId');
        return res.status(200).json({
            success: true,
            data: cart ? cart.items : []
        });
    } catch (error) {
        console.error("Error fetching cart:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch cart" });
    }
});

app.post('/api/check-out', async (req, res) => {
    try {
        const sessionID = req.headers['session-id'];
        if (!sessionID) {
            return res.status(400).json({
                success: false,
                message: "Session ID is required to place an order."
            });
        }
        const {
            name, email, phoneNum, address, city, zipCode,
            homeType, shippingMethod, paymentMethod, items,
            totalAmount, orderStatus
        } = req.body;

        const cleanEmail = typeof email === 'string' ? email.trim() : '';
        if (!cleanEmail || !cleanEmail.includes('@')) {
            return res.status(400).json({
                success: false,
                message: "A valid customer email address is required."
            });
        }

        if (!items || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Cart is empty."
            });
        }

        const productsToUpdate = [];
        const verifiedEmailItems = [];
        let calculatedSubtotal = 0;

        for (const item of items) {
            const productId = item.productId?._id || item.productId || item._id;
            const purchasedQty = Number(item.quantity) || 1;

            const product = await Product.findById(productId);
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: `Product with ID ${productId} not found.`
                });
            }
            if (product.stockQuantity < purchasedQty) {
                return res.status(400).json({
                    success: false,
                    message: `Not enough stock for ${product.productName}. Only ${product.stockQuantity} left.`
                });
            }

            productsToUpdate.push({ document: product, purchasedQty });
            calculatedSubtotal += product.price * purchasedQty;

            const rawImage = product.productImages?.[0] || '';
            const fullImageUrl = rawImage.startsWith('http')
                ? rawImage
                : rawImage
                    ? `${process.env.VITE_API_URL || 'http://localhost:3000'}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`
                    : '';

            verifiedEmailItems.push({
                name: product.productName,
                category: product.category,
                image: fullImageUrl,
                quantity: purchasedQty,
                price: product.price
            });
        }

        for (const target of productsToUpdate) {
            target.document.stockQuantity -= target.purchasedQty;
            await target.document.save();
        }

        const finalTotal = Number(totalAmount) || calculatedSubtotal;

        const createOrder = await Order.create({
            name: name?.trim(),
            email: cleanEmail,
            phoneNum,
            address,
            city,
            zipCode,
            homeType,
            shippingMethod,
            paymentMethod,
            sessionId: sessionID,
            items,
            totalAmount: finalTotal,
            orderStatus: orderStatus || 'Pending'
        });

        await Cart.deleteMany({ sessionId: sessionID });

        const formattedAddress = [address, city, zipCode].filter(Boolean).join(', ');

        console.log(`Sending order confirmation email to: ${cleanEmail}`);
        try {
            const info = await emailService.sendOrderConfirmationEmail(cleanEmail, name?.trim() || 'Customer', {
                orderId: createOrder._id.toString().slice(-6).toUpperCase(),
                items: verifiedEmailItems,
                totalAmount: createOrder.totalAmount,
                shippingAddress: formattedAddress,
                phoneNum: createOrder.phoneNum,
                homeType: createOrder.homeType,
                shippingMethod: createOrder.shippingMethod,
                paymentMethod: createOrder.paymentMethod,
                orderStatus: createOrder.orderStatus,
                orderDate: new Date(createOrder.createdAt || Date.now()).toLocaleDateString('en-PK', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                })
            });
            console.log(`Email sent to ${cleanEmail} | Accepted:`, info.accepted, '| Rejected:', info.rejected);
        } catch (emailErr) {
            console.error(`Order confirmation email failed for ${cleanEmail}:`, emailErr.response || emailErr);
        }

        return res.status(201).json({
            success: true,
            data: createOrder,
            message: "Order was created successfully!"
        });
    } catch (error) {
        console.error('Checkout Error:', error);
        return res.status(500).json({
            success: false,
            message: "Failed to place order. Please check the data.",
            error: error.message
        });
    }
});

app.get('/api/orders', isAdmin, async (req, res) => {
    try {
        const orders = await Order.find({}).sort({ createdAt: -1 }).populate('items.productId');
        if (!orders) {
            return res.status(201).json({
                message: "there is no order yet..",
                data: [],
                success: false
            });
        }
        res.status(200).json({
            message: "...",
            data: orders,
            success: true
        });
    } catch (error) {
        console.error('orders loading error:', error);
        res.status(500).json({
            success: false,
            message: "Failed to load orders. Please check the data.",
            error: error.message
        });
    }
});

app.patch('/api/orders/:id', isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const updatedOrder = await Order.findByIdAndUpdate(
            id,
            { status: status || 'completed' },
            { new: true }
        );
        if (!updatedOrder) {
            return res.status(404).json({
                message: "Order not found.",
                success: false
            });
        }
        res.status(200).json({
            message: "Order status updated successfully.",
            data: updatedOrder,
            success: true
        });
    } catch (error) {
        console.error('order update error:', error);
        res.status(500).json({
            success: false,
            message: "Failed to update order status.",
            error: error.message
        });
    }
});

app.delete('/api/orders/:id', isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const deletedOrder = await Order.findByIdAndDelete(id);
        if (!deletedOrder) {
            return res.status(404).json({
                message: "Order not found.",
                success: false
            });
        }
        res.status(200).json({
            message: "Order deleted successfully.",
            data: deletedOrder,
            success: true
        });
    } catch (error) {
        console.error('order delete error:', error);
        res.status(500).json({
            success: false,
            message: "Failed to delete order.",
            error: error.message
        });
    }
});
app.get('/api/admin-page', isAdmin, async (req, res) => {
    try {
        const admin = await Admin.findOne({ email: req.admin.email });
        console.log(admin)
        if (!admin) {
            return res.status(401).json({
                message: "Admin not found",
                data: [],
                success: false
            })
        }
        res.status(200).json({
            message: ".....",
            success: true,
            data: admin
        })
    } catch (error) {
        console.error('Admin details loading error:', error);
        res.status(500).json({
            success: false,
            message: "Failed to get Admin details. Please check the data.",
            error: error.message
        });
    }
})
app.put('/api/change-password', isAdmin, async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;

        if (!oldPassword || !newPassword || typeof oldPassword !== 'string' || typeof newPassword !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Both current and new passwords are required.',
            });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters long.',
            });
        }
        if (oldPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from your current password.',
            });
        }
        const admin = await Admin.findById(req.admin._id).select('+password');
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin account not found.',
            });
        }

        const isMatch = await bcrypt.compare(oldPassword, admin.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid current password.',
            });
        }

        // Let the Admin schema's pre('save') hook hash newPassword once
        admin.password = newPassword;
        await admin.save();

        return res.status(200).json({
            success: true,
            message: 'Password updated successfully.',
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to update password.',
            error: error.message,
        });
    }
});
async function isAdmin(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        const token =
            authHeader && authHeader.startsWith('Bearer ')
                ? authHeader.split(' ')[1]
                : req.cookies?.superAdminToken;
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is missing. Please log in.",
                errorType: "AUTH_TOKEN_MISSING"
            });
        }
        const decoded = jwt.verify(token, process.env.MONGO_JWT);
        const admin = await Admin.findById(decoded.id);
        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized access",
                message: "This account is either not an admin or has been deactivated.",
                code: "ADMIN_INACTIVE"
            });
        }
        req.admin = admin;
        next();
    } catch (error) {
        console.error("Admin Auth Error:", error.message);
        res.clearCookie('superAdminToken');
        return res.status(401).json({
            success: false,
            message: "Your session has expired or is invalid. Please log in again.",
            redirectTo: "/admin/login"
        });
    }
}

if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Server running locally on http://localhost:${PORT}`);
    });
}

module.exports = app;