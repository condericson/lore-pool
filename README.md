# LorePool — Discover Magic Through Lore

LorePool is a unique deck-building tool for Magic: The Gathering that searches for cards based on their narrative and thematic connection to a legendary character, rather than just their mechanics.

## 📜 What is "Lore-Based Search"?

Traditional MTG search engines focus on keywords, power/toughness, or mana cost. LorePool is different. When you search for a character like **"Jace"**, our Lore Engine analyzes the story-driven connections between cards. This includes:
- Cards Jace has appeared on or is mentioned in the flavor text.
- Spells associated with his telepathic and illusionist abilities.
- Characters and artifacts from the planes he has visited (Ravnica, Zendikar, Innistrad, etc.).
- Thematic synergy that follows the character's narrative arc.

The result is a deck that doesn't just play well—it tells a story.

---

## 🛠️ Prerequisites

Before running LorePool, ensure you have the following installed:
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

---

## 🚀 Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/condericson/lore-pool.git
cd mana-pool-app
npm install
cd server
npm install
```

### 2. Configure Environment
Create a `.env` file in the `server/` directory and add your ManaPool credentials:
```env
PORT=3000
MANAPOOL_EMAIL=your-email@example.com
MANAPOOL_TOKEN=your-access-token
```
*Note: These credentials are required to fetch real-time pricing and create pending orders.*

### 3. Run Locally
Open two terminal windows:

**Terminal 1 (Backend API):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend App):**
```bash
npm run start
```
The application will be available at `http://localhost:4200`.

---

## 📖 How to Use LorePool

1.  **Start a Search**: Type a character name (e.g., "Jace") in the top search bar. 
2.  **Explore Results**: Look through the cards narratively connected to Jace. Hover over art to see details or click the image to expand the view.
3.  **Build Your Deck**: 
    - Click **"Make Commander"** to set a card as your deck's leader.
    - Click **"Add to Deck"** to include cards in your 99.
4.  **View Pricing**: As you add cards, LorePool automatically fetches the lowest prices from **ManaPool** based on your quality (NM, LP) and finish (Foil, Non-Foil) preferences.
5.  **Aggregated Checkout**: Once ready, click **"Checkout on ManaPool"** in the sidebar. You'll receive a summary of your consolidated pending order, ready for purchase!

---

## 🧪 Running Tests

### Frontend (Karma/Jasmine)
```bash
npm test
```

### Backend (Jest)
```bash
cd server
npm test
```
