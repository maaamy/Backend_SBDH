import express from "express";
import dotenv from "dotenv";
import * as helpers from "../helpers/customerHelpers.js";

dotenv.config();

const router = express.Router();

router.get("/:id/cart", async (req, res) => {
    try {
        const clientId = req.params.id;
        const cart = await helpers.fetchCartByClientId(clientId);
        res.json({ cart });
    } catch (err) {
        res.status(500).json({ error: "Error fetching cart" });
    }
});

router.post("/:id/cart", async (req, res) => {
    try {
        const clientId = req.params.id;
        const { variantId, quantity } = req.body;
        const item = await helpers.addToCart(clientId, variantId, quantity);
        res.json({ item });
    } catch (err) {
        res.status(500).json({ error: "Error adding to cart" });
    }
});

router.put("/cart/:cartItemId", async (req, res) => {
    try {
        const { cartItemId } = req.params;
        const { quantity } = req.body;
        const item = await helpers.updateCartItem(cartItemId, quantity);
        res.json({ item });
    } catch (err) {
        res.status(500).json({ error: "Error updating cart item" });
    }
});

router.delete("/cart/:cartItemId", async (req, res) => {
    try {
        const { cartItemId } = req.params;
        await helpers.removeCartItem(cartItemId);
        res.status(200).json({ message: "Cart item removed" });
    } catch (err) {
        res.status(500).json({ error: "Error removing cart item" });
    }
});

router.post("/:id/orders", async (req, res) => {
    try {
        const clientId = req.params.id;
        const { cartItems, total, adresseLivraison } = req.body;
        const order = await helpers.createOrder(clientId, cartItems, total, adresseLivraison);
        res.json({ order });
    } catch (err) {
        res.status(500).json({ error: "Error creating order" });
    }
});

router.get("/:id/orders", async (req, res) => {
    try {
        const clientId = req.params.id;
        const orders = await helpers.fetchOrdersByClientId(clientId);
        res.json({ orders });
    } catch (err) {
        res.status(500).json({ error: "Error fetching orders" });
    }
});

router.put("/orders/:orderId/cancel", async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await helpers.cancelOrder(orderId);
        res.json({ order });
    } catch (err) {
        res.status(500).json({ error: "Error cancelling order" });
    }
});

router.get("/:id/notifications", async (req, res) => {
    try {
        const userId = req.params.id;
        const notifications = await helpers.fetchNotifications(userId);
        res.json({ notifications });
    } catch (err) {
        res.status(500).json({ error: "Error fetching notifications" });
    }
});

router.put("/notifications/:notificationId/read", async (req, res) => {
    try {
        const { notificationId } = req.params;
        await helpers.markNotificationAsRead(notificationId);
        res.status(200).json({ message: "Notification marked as read" });
    } catch (err) {
        res.status(500).json({ error: "Error marking notification as read" });
    }
});

router.post("/reviews", async (req, res) => {
    try {
        const { clientId, productId, commentaire, note } = req.body;
        const review = await helpers.addReview(clientId, productId, commentaire, note);
        res.json({ review });
    } catch (err) {
        res.status(500).json({ error: "Error adding review" });
    }
});

router.get("/reviews/:productId", async (req, res) => {
    try {
        const { productId } = req.params;
        const reviews = await helpers.fetchReviewsByProductId(productId);
        res.json({ reviews });
    } catch (err) {
        res.status(500).json({ error: "Error fetching reviews" });
    }
});

router.get("/:id", async(req, res) => {
    try {
        const id = req.params.id; 
        const customer = await helpers.fetchCustomerById(id);

        res.json({
            customer
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération du client" });
    }
});

router.post("/:id", async(req, res) => {
    try {
        const form = req.body;
        const customer = await helpers.updateCustomerProfile(form);

        res.json({
            customer
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la mise à jour du client" });
    }
});

export default router;