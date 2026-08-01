import { createClient } from "@supabase/supabase-js";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read environment variables
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Error: Missing SUPABASE_URL or SUPABASE_SECRET_KEY in environment variables.");
  console.error("Make sure to run the script with: node --env-file=.env scripts/export-users.js");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);

async function exportUsers() {
  console.log("Fetching users from Supabase Auth...");
  const allUsers = [];
  let page = 1;
  const perPage = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      console.error("Error fetching users:", error);
      process.exit(1);
    }

    if (data && data.users.length > 0) {
      allUsers.push(...data.users);
      page++;
      // If we got exactly perPage, there might be more
      hasMore = data.users.length === perPage;
    } else {
      hasMore = false;
    }
  }

  console.log(`Successfully fetched ${allUsers.length} users.`);

  // Create the export folder
  const exportDir = path.join(__dirname, "..", "exported_users");
  await fs.mkdir(exportDir, { recursive: true });

  const exportPath = path.join(exportDir, "users.json");
  await fs.writeFile(exportPath, JSON.stringify(allUsers, null, 2));

  console.log(`\nExport complete! Users saved to: ${exportPath}`);
}

exportUsers().catch(console.error);
