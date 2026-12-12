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
        enum: ['House', 'Apartment', 'Office', 'Other'],
        default: 'House'
    },
    shippingMethod: { 
        type: String, 
        required: true 
    },
    paymentMethod: { 
        type: String, 
        enum: ['COD', 'JazzCash', 'Easypaisa'], // Updated from ['COD', 'Bank']
        required: true 
    },
    paymentStatus: {
        type: String,
        enum: ['Unpaid', 'Pending Verification', 'Verified', 'Failed'],
        default: 'Unpaid'
    },
    transactionId: {
        type: String,
        trim: true,
        default: '' // Optional 11/12-digit TID from JazzCash/Easypaisa SMS
    },
    sessionId: { 
        type: String, 
        required: true 
    },
    items: [{
        productId: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'product',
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
        enum: ['Awaiting Payment', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Pending'
    }
}, { 
    timestamps: true 
});

module.exports = mongoose.model('Order', orderSchema);