// ============================================================
// BEYZAA — Supabase configuration
// ------------------------------------------------------------
// 1. Create a free project at https://supabase.com
// 2. Go to Project Settings → API
// 3. Copy "Project URL" and "anon public" key below
// ============================================================
const SUPABASE_URL = "https://zxgwlpoputqlmjcoljom.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_PLrmQtGxm_dIe2oQjxOOhg_LgvQe3Gl";

// Simple admin PIN — change this before you launch.
// This is a lightweight gate, not real authentication.
// For a public store handling real orders, upgrade to Supabase Auth later.
const ADMIN_PIN = "2580";

const CURRENCY = "Rs. ";

function fmtPrice(n) {
  return CURRENCY + Number(n).toLocaleString("en-PK");
}
