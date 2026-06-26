# Katha India - Handloom Storefront Prototype

A premium, minimalist storefront celebrating contemporary cuts and diverse fabric collections (Denim, Silk, Cotton, Linen, and Knitwear).

## Project Structure
- [index.html](file:///d:/Final_Project_Intership/index.html) - Main markup containing all 46 products across 9 categories, featured collections, and interactive payment modals.
- [script.js](file:///d:/Final_Project_Intership/script.js) - Interactive logic managing the shopping cart, guest checkout validation, dynamic tax/fee calculations, and order placement.
- [styles.css](file:///d:/Final_Project_Intership/styles.css) - Custom responsive stylesheet utilizing a premium warm color palette and Outfit/Inter typography.

---

## How to Run & Serve the Project

Since this is a static web application, you do not need heavy compilers or bundlers. You can serve the files locally using any lightweight development server:

### Option 1: Using Node.js (npx)
If you have Node.js installed, run this command in your terminal to start a hot-reloading dev server:
```bash
npx live-server
```
*This will automatically launch the app in your browser and reload whenever you edit the HTML, CSS, or JS.*

### Option 2: Using Python
If you have Python installed, run:
```bash
python -m http.server 8000
```
Then open [http://localhost:8000](http://localhost:8000) in your browser.

### Option 3: VS Code "Live Server" Extension
1. Open the project folder in VS Code.
2. Install the **Live Server** extension (by Ritwick Dey).
3. Click **"Go Live"** in the bottom-right status bar or right-click `index.html` and select **"Open with Live Server"**.

---

## Interactive Checkout Flow Guide

1. **Category Filtering**: Use the filters bar to view products segmented by Men, Women, Kids, Baby, Accessories, Toys, Home & Living, Footwear, and Bags.
2. **Add to Bag**: Select sizing on product cards and click **Add to Bag** to open the cart drawer.
3. **Guest Checkout Guard**:
   - If not logged in, clicking **Proceed to Checkout** displays a notification: *"Login and signup are required to place an order"* and automatically redirects you to the authentication modal.
   - Enter your email and password to log in.
4. **Checkout and Payment Form**:
   - Displays a breakdown of the Subtotal, **GST (12%)**, and **Platform Fee (₹49)**.
   - Choose a payment method: Card, GPay, or UPI. Selecting a method dynamically toggles form input validation fields *without placing the order immediately*.
5. **Complete Order**: Click **Pay & Place Order** to process the payment and view your final receipt invoice with the matching tax/fee structure.
