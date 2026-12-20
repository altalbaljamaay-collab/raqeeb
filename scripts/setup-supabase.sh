#!/bin/bash
# سكريبت يطبع خطوات إعداد مشروع Supabase
echo "📋 خطوات إعداد Supabase:"
echo "1. افتح: https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/sql/new"
echo "2. الصق محتوى: supabase/migrations/001_initial.sql"
echo "3. اضغط Run"
echo "4. أنشئ buckets (Private): raqeeb-snapshots, raqeeb-clips"
echo "5. أنشئ مستخدم admin@raqeeb.local من Authentication → Users"
echo "6. شغّل scripts/seed-admin.sql في SQL Editor"
