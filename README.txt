KHMERPOS PROJECT GOALS
======================

Project Name:
KhmerPOS

Project Vision:
KhmerPOS is a production-grade Restaurant POS, Delivery, Inventory, and Hyperlocal Commerce platform for Cambodia.

The platform should start as a powerful Restaurant POS system and later expand into a scalable multi-vendor marketplace, grocery delivery platform, pharmacy delivery platform, SaaS store builder, and multi-city commerce operating system.

MAIN GOAL
=========

Build a modern, scalable, secure, and production-ready POS + hyperlocal ecommerce platform using:

- Laravel 12
- PHP 8+
- REST API
- Laravel Sanctum
- MySQL
- Redis
- React.js
- Vite
- Tailwind CSS
- Queue workers
- Real-time order updates
- Clean admin dashboard

CORE MVP GOALS
==============

1. Restaurant POS
-----------------
The first version must focus on restaurant POS operations.

Features:
- Create POS orders
- Dine-in orders
- Takeaway orders
- Delivery orders
- Table management
- Split bill
- Print invoice
- Kitchen Order Ticket / KOT
- Hold order
- Cancel order
- Cashier workflow
- Fast product selection screen

2. Product Management
----------------------
The system must support flexible product management.

Features:
- Categories
- Subcategories
- Products
- Product variants
- Product pricing
- Product images
- Product availability
- Product SKU
- Add-ons and modifiers in future

3. Inventory Management
------------------------
Inventory must be designed properly from the beginning.

Features:
- Stock tracking
- Stock in
- Stock out
- Stock adjustment
- Low stock alerts
- Stock movement history
- Branch-level stock
- Product stock quantity

Important Rule:
Never update stock without creating a stock movement history record.

4. Order Management
-------------------
The system must support all important order types.

Order Types:
- Dine-in
- Takeaway
- Delivery
- POS order
- Online order in future
- Marketplace order in future

Order Status Flow:
- pending
- accepted
- preparing
- ready
- assigned_to_rider
- picked_up
- delivered
- cancelled
- refunded

Important Rule:
Every order status change must be stored in order status history.

5. Payment System
-----------------
The system must support local Cambodian payment needs.

Payment Methods:
- Cash
- Card
- Bakong QR
- Wallet in future
- Online payment gateway in future

Important Rules:
- Every payment must have a transaction record.
- Payment callback must be idempotent.
- Never mark one payment as paid twice.
- Store payment reference and gateway response.

6. Customer Management
----------------------
The system must support customer records.

Features:
- Customer profile
- Customer phone number
- Customer address
- Order history
- Loyalty points in future
- Customer wallet in future

7. Admin Dashboard
------------------
The admin dashboard must be clean, modern, and useful.

Dashboard Data:
- Today sales
- Monthly revenue
- Total orders
- Active vendors
- Low stock products
- Best-selling products
- Cancelled orders
- Payment status
- Delivery status
- Daily/monthly statistics

FRONTEND GOALS
==============

Frontend Stack:
- React.js
- Vite
- Tailwind CSS
- React Router
- Lucide React icons

Frontend Pages:
- Login page
- Dashboard page
- POS page
- Inventory page
- Vendors page
- Delivery page
- Payments page
- Settings page

Frontend Requirements:
- Clean admin UI
- Responsive layout
- Sidebar navigation
- Protected routes
- Login/logout
- API connection to Laravel backend
- Easy expansion for future modules

BACKEND GOALS
=============

Backend Stack:
- Laravel 12
- PHP 8+
- Laravel Sanctum
- MySQL
- Redis
- REST API

Backend Requirements:
- API versioning with /api/v1
- Authentication
- Role-based access
- Clean controllers
- Service layer
- Request validation
- API resource responses
- Database transactions for orders, stock, and payments
- Queue jobs for heavy tasks
- Audit logs in future

CURRENT API STRUCTURE
=====================

Base API:
http://127.0.0.1:8000/api/v1

Current Auth Endpoints:
POST /api/v1/auth/login
GET  /api/v1/auth/me
POST /api/v1/auth/logout

Health Check:
GET /api/v1/health

Demo Admin:
Email: admin@khmerpos.com
Password: password

LOCAL DEVELOPMENT URLS
======================

Backend:
http://127.0.0.1:8000

Frontend:
http://127.0.0.1:5173

Login:
http://127.0.0.1:5173/login

PLATFORM EXPANSION GOALS
========================

After MVP, KhmerPOS should expand into:

1. Hyperlocal Delivery
----------------------
- Delivery zones
- Rider assignment
- Delivery fee calculation
- Rider live tracking
- Delivery status
- Customer order tracking

2. Multi-Vendor Marketplace
----------------------------
- Vendor registration
- Vendor approval
- Vendor stores
- Vendor products
- Vendor orders
- Commission system
- Vendor payout
- Vendor dashboard

3. Grocery Delivery
-------------------
- Grocery products
- Product units
- Stock control
- Store-based inventory
- Delivery scheduling

4. Pharmacy Delivery
--------------------
- Pharmacy stores
- Product listing
- Controlled product rules in future
- Delivery management

5. SaaS Store Builder
---------------------
- Vendor storefront
- Custom store page
- Store banners
- Store categories
- Store subscription plans

6. Multi-City Operations
------------------------
- City management
- Zone management
- Branch management
- Delivery radius
- City-based vendor discovery

RECOMMENDED MODULES
===================

Backend Modules:
- Auth Module
- Business Module
- Branch Module
- POS Module
- Catalog Module
- Inventory Module
- Order Module
- Payment Module
- Delivery Module
- Vendor Module
- Customer Module
- Rider Module
- Report Module
- Notification Module
- Settings Module
- CMS Module
- Promotion Module

DATABASE DESIGN RULES
=====================

Every important business table should support:
- id
- uuid where needed
- business_id where needed
- branch_id where needed
- vendor_id where needed
- status
- created_by
- updated_by
- created_at
- updated_at
- deleted_at where needed

Important Database Rules:
- Never hard-delete financial records.
- Keep order item price copied at order time.
- Keep product name copied at order time.
- Keep stock movement history.
- Keep payment transaction history.
- Keep order status history.
- Use database transactions for order creation.
- Use database transactions for payment confirmation.
- Use database transactions for stock deduction.

SECURITY GOALS
==============

Security Requirements:
- Laravel Sanctum authentication
- Protected admin routes
- Role-based permissions
- Strong validation
- Rate limiting
- Secure payment callback verification
- Audit logs
- User activity logs
- Admin-only sensitive settings
- No raw database IDs exposed in public URLs in future

DEVELOPMENT RULES
=================

1. PowerShell Command Format
----------------------------
All future code updates should be provided as Windows PowerShell commands.

Preferred file writing style for PHP files:
Use UTF-8 without BOM.

Example:
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText("path\file.php", $content, $utf8NoBom)

2. Avoid UTF-8 BOM in PHP Files
-------------------------------
PHP files must not be saved with UTF-8 BOM.

Reason:
Laravel/PHP can throw this error:
Namespace declaration statement has to be the very first statement.

3. Backend and Frontend Must Run Separately
------------------------------------------
Backend:
php artisan serve --host=127.0.0.1 --port=8000

Frontend:
npm run dev

4. Clear Cache After Backend Code Changes
-----------------------------------------
Use:
php artisan optimize:clear

MVP BUILD ORDER
===============

Step 1:
Authentication and protected admin login

Step 2:
Business and branch setup

Step 3:
Categories, products, and variants

Step 4:
Inventory stock and stock movements

Step 5:
POS order creation

Step 6:
Payment handling

Step 7:
Kitchen order ticket / KOT

Step 8:
Invoice printing

Step 9:
Dashboard statistics

Step 10:
Delivery order workflow

Step 11:
Vendor module

Step 12:
Marketplace storefront

Step 13:
Rider management

Step 14:
CMS homepage builder

Step 15:
Multi-city operations

FINAL PROJECT DIRECTION
=======================

KhmerPOS should become:

A Cambodia-focused POS-first commerce operating system.

Start with:
Restaurant POS + Inventory + Payment + Admin Dashboard

Then expand to:
Delivery + Customer Ordering

Then expand to:
Multi-vendor Marketplace

    Then expand to:
    Grocery + Pharmacy + SaaS Store Builder

Then expand to:
Multi-city Enterprise Commerce Platform

END OF README
=============