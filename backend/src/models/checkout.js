const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true 
    },
    email: { 
        type: String, 
        required: true 
    },
    phoneNum: { 
        type: String, 
        required: true 
    },
    address: { 
        type: String, 
        required: true 
    },
    city: { 
        type: String, 
        required: true 
    },
    zipCode: { 
        type: String, 
        required: true 
    },
    homeType: { 
        type: String, 
        enum: ['House', 'Apartment', 'Office', 'Other'], // Restricts input to these exact words
        default: 'House'
    },
    shippingMethod: { 
        type: String, 
        required: true 
    },
    paymentMethod: { 
        type: String, 
        enum: ['COD', 'Bank'], // Restricts input to Cash on Delivery or Bank Transfer
        required: true 
    },
    sessionId: { 
        type: String, 
        required: true 
    },
    items: [{
        productId: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'product', // Assuming your product model is named 'Product'
            required: true 
        },
        quantity: { 
            type: Number, 
            required: true,
            default: 1
        }
    }],
    totalAmount: { 
        type: Number, 
        required: true 
    },
    orderStatus: {
        type: String,
        enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Pending'
    }
}, { 
    timestamps: true // Automatically creates 'createdAt' and 'updatedAt' timestamps
});

module.exports = mongoose.model('Order', orderSchema);