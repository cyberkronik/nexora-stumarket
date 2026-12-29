#Nexora_student

Build a campus student marketplace called **Nexora Market** using React (17+), TailwindCSS, Firebase (or Supabase), and PayFast. Follow these requirements exactly:

---

## Project Overview:

- A secure marketplace where university students buy and sell physical products and services.

- Products: Phones, Hair (products & services), Clothes, Gadgets, Textbooks, etc.

- Users: Buyers, Sellers, Admin.

- Key features: 2FA authentication, verified student sellers, real-time inbox messaging, reviews & ratings, PayFast escrow payment, trusted seller badges.

---

## Functional Requirements:

1. **Authentication:**

   - Register & login with university email.

   - Upload student ID for verification.

   - Implement **Two-Factor Authentication (2FA)** via email or SMS.

   - Secure password storage (hashed) and role-based access (buyer, seller, admin).

2. **Seller Verification & Profile:**

   - Manual admin approval after verification.

   - Verified badge displayed on profile & listings.

   - Trusted seller badge awarded after 100+ successful sales.

   - Seller profile page shows:

     - Photo of seller

     - Products/services

     - Ratings and reviews

     - Contact button to open inbox thread.

3. **Marketplace & Product Listings:**

   - Categories: Phones, Hair, Clothes, Gadgets.

   - Multi-image gallery for each product.

   - Price, description, condition, seller info.

   - Category filter and search bar.

   - “Buy Now” button triggers PayFast escrow.

4. **Messaging / Inbox:**

   - Real-time conversation threads between buyer and seller.

   - Notifications for new messages.

   - Clean mobile-first UI.

5. **Payments / Escrow:**

   - Integrate **PayFast** for South African users.

   - Buyer pays → funds held → released after confirmation.

   - Admin mediates disputes.

   - Include sandbox/test mode.

6. **Reviews & Ratings:**

   - Buyers can leave 1–5 stars + optional text review.

   - Average rating displayed on seller profile.

   - Trusted seller badge unlocks at 100+ sales.

7. **Admin Dashboard:**

   - Approve/reject seller verifications.

   - Suspend or delete listings.

   - Monitor disputes and transactions.

   - Track analytics: total listings, top sellers, revenue.

---

## Technical Requirements:

- **Frontend:** React functional components + hooks, TailwindCSS, Framer Motion for animations.

- **Routing:** React Router v6.

- **State Management:** React Context API (AuthContext, ProductContext, ChatContext).

- **Backend:** Firebase (Auth, Realtime Database / Firestore, Storage for images and IDs) OR Supabase.

- **Messaging:** Realtime database or WebSocket for inbox.

- **Payments:** PayFast integration with escrow.

- **Hosting:** Vercel / Netlify.

- **Responsive:** Mobile-first UI.

- **Theme:** Light/Dark toggle.

---

## Architecture:

- Modular React project structure:

- Ensure **no duplicate identifiers**, e.g., `App` is exported once and imported correctly.

- Include **loading states, error handling, and form validation**.

- Escrow flow and 2FA must be **secure and atomic**.

---

## Deliverables:

- Fully working MVP web application.

- Authentication + 2FA workflow.

- Verified student seller registration.

- Product listing with multi-image gallery and categories.

- Real-time inbox messaging.

- Reviews, ratings, and trusted seller badges.

- PayFast escrow payment system.

- Admin dashboard for seller management.

- Mobile-first, clean UI.

---

### Extra Notes:

- Use **React 17+** — remove unnecessary `import React` statements in functional components.

- Write clean, maintainable, and scalable code.

- MVP must be ready to launch **within 1 month**.  optimize the performance and provide security checks and scans

This project was built by FallNex Industries

**Live app**: https://nexora-studentsmarket.vercel.app/


- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

For deployment, enable TOTP multi-factor authentication in the Supabase Auth settings and apply all migrations in `supabase/migrations`. Authenticator enrollment is enforced at sign-in, protected routes, and database policies.

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
