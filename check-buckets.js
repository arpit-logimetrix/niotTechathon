import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const env = fs.readFileSync(".env", "utf8");
const urlMatch = env.match(/SUPABASE_URL="(.*?)"/);
const keyMatch = env.match(/SUPABASE_SECRET_KEY="(.*?)"/);

if (!urlMatch || !keyMatch) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env");
  process.exit(1);
}

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function checkBuckets() {
  const { data, error } = await supabase.storage.listBuckets();
  if (error) {
    console.error("Error listing buckets:", error.message);
    process.exit(1);
  }
  
  const bucketNames = data.map(b => b.name);
  console.log("Available buckets:", bucketNames);
  
  if (!bucketNames.includes("registration-docs")) {
    console.log("❌ registration-docs bucket is MISSING!");
  } else {
    console.log("✅ registration-docs bucket exists!");
  }
}

checkBuckets();
