import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Language = "ar" | "en";

const translations: Record<string, string> = {
  "مرحباً بك": "Welcome",
  "لوحة التحكم": "Dashboard",
  "إدارة الأعضاء": "Members",
  "المدفوعات": "Payments",
  "دليل الحسابات": "Chart of Accounts",
  "الإيرادات": "Revenues",
  "المصروفات": "Expenses",
  "إضافة عضو جديد": "Add New Member",
  "إدارة المؤسسات": "Organization Management",
  "سجل العمليات": "Audit Log",
  "الإعدادات": "Settings",
  "أدوات النظام": "System Tools",
  "القائمة الرئيسية": "Main Menu",
  "تسجيل الخروج": "Log Out",
  "إدارة المنصة": "Platform Administration",
  "المؤسسة": "Organization",
  "الوضع الداكن": "Dark Mode",
  "الوضع الفاتح": "Light Mode",
  "تفعيل الوضع الداكن": "Enable dark mode",
  "تفعيل الوضع الفاتح": "Enable light mode",
  "إغلاق القائمة": "Close menu",
  "فتح القائمة": "Open menu",
  "قائمة حساب المستخدم": "User account menu",
  "المستخدم": "User",
  "إدارة الالتزامات المالية": "Financial Commitment Management",
  "جميع الحقوق محفوظة": "All rights reserved",
  "الأعضاء": "Members",
  "الالتزامات": "Commitments",
  "الالتزام": "Commitment",
  "الالتزام الحالي": "Current Commitment",
  "الالتزام المستقبلي": "Future Commitment",
  "إجمالي الأعضاء النشطين": "Total Active Members",
  "إجمالي الالتزامات بعد توحيدها شهرياً": "Total Monthly-Equivalent Commitments",
  "إجمالي التحصيل": "Total Collections",
  "إجمالي المبالغ المتأخرة": "Total Overdue Amount",
  "إجمالي المبالغ المحصلة": "Total Collected Amount",
  "إجمالي المبالغ المستحقة": "Total Due Amount",
  "إجمالي المتبقي": "Total Remaining",
  "إجمالي المستحقات": "Total Dues",
  "الأقساط المتأخرة": "Overdue Installments",
  "الإدارة المالية": "Financial Management",
  "الإيراد": "Revenue",
  "المصروف": "Expense",
  "الاسم بالكامل": "Full Name",
  "اسم العضو": "Member Name",
  "اسم المؤسسة": "Organization Name",
  "اسم المستخدم": "Username",
  "رقم الهاتف": "Phone Number",
  "البريد الإلكتروني": "Email",
  "الحالة": "Status",
  "التفاصيل": "Details",
  "التصنيف": "Category",
  "المبلغ": "Amount",
  "المبلغ الموزع": "Allocated Amount",
  "المحصل": "Collected",
  "المستحق": "Due",
  "المستخدمون": "Users",
  "المعرف": "ID",
  "الوصف": "Description",
  "السنة": "Year",
  "الفترة": "Period",
  "الفترة المحددة": "Selected Period",
  "الكل": "All",
  "تاريخ الانضمام": "Joining Date",
  "تاريخ الدفع": "Payment Date",
  "تاريخ البداية": "Start Date",
  "من تاريخ": "From Date",
  "إلى تاريخ": "To Date",
  "إضافة": "Add",
  "إضافة العضو": "Add Member",
  "إضافة المستخدم": "Add User",
  "إضافة حساب جديد": "Add New Account",
  "إضافة مستخدم": "Add User",
  "إضافة مصروف": "Add Expense",
  "إنشاء الحساب": "Create Account",
  "إنشاء المؤسسة": "Create Organization",
  "إنشاء مؤسسة جديدة": "Create New Organization",
  "تسجيل الدخول": "Log In",
  "تسجيل إيراد": "Record Revenue",
  "تسجيل إيراد جديد": "Record New Revenue",
  "تسجيل مصروف جديد": "Record New Expense",
  "حفظ التعديلات": "Save Changes",
  "حفظ التغييرات": "Save Changes",
  "حفظ العملية": "Save Transaction",
  "تأكيد": "Confirm",
  "إلغاء": "Cancel",
  "إغلاق": "Close",
  "حذف": "Delete",
  "تعديل": "Edit",
  "تفعيل": "Activate",
  "تعطيل": "Deactivate",
  "إعادة التفعيل": "Reactivate",
  "إعادة فتح": "Reopen",
  "عرض التفاصيل": "View Details",
  "عرض كل البيانات": "View All Data",
  "عرض تفاصيل العضو": "View Member Details",
  "بحث وتصفية سجل العمليات": "Search and Filter Audit Log",
  "البحث وتصفية سجل العمليات": "Search and Filter Audit Log",
  "ابحث بالاسم أو المعرف أو رقم الهاتف": "Search by name, ID, or phone number",
  "ابحث باسم العضو أو رقم الإيصال...": "Search by member name or receipt number...",
  "ابحث باسم المؤسسة أو الكود...": "Search by organization name or code...",
  "ابحث باسم المستخدم أو رقمه...": "Search by username or number...",
  "ابحث بكود الحساب أو الاسم...": "Search by account code or name...",
  "ابحث في النتائج الحالية...": "Search current results...",
  "جاري التحميل...": "Loading...",
  "جاري تحميل المدفوعات...": "Loading payments...",
  "جارٍ الإضافة...": "Adding...",
  "جارٍ التأكيد...": "Confirming...",
  "جارٍ التسجيل...": "Recording...",
  "جارٍ التنفيذ...": "Processing...",
  "جارٍ الحفظ...": "Saving...",
  "جارٍ تسجيل الدخول...": "Signing in...",
  "جارٍ حفظ التعديلات...": "Saving changes...",
  "لا توجد نتائج مطابقة.": "No matching results.",
  "لا توجد تغييرات لحفظها.": "There are no changes to save.",
  "لا توجد تفاصيل إضافية مسجلة": "No additional details recorded",
  "لا توجد مؤسسات حتى الآن. أنشئ أول مؤسسة للبدء.": "No organizations yet. Create the first organization to get started.",
  "لا توجد مدفوعات في هذه الفترة": "No payments in this period",
  "مدفوع": "Paid",
  "غير مدفوع": "Unpaid",
  "مدفوع جزئياً": "Partially Paid",
  "مدفوع جزئيًا": "Partially Paid",
  "متأخر": "Overdue",
  "مغلق": "Closed",
  "نشط": "Active",
  "غير نشط": "Inactive",
  "غير معروف": "Unknown",
  "نعم": "Yes",
  "لا": "No",
  "شهري": "Monthly",
  "ربع سنوي": "Quarterly",
  "ربع سنوي (كل 3 شهور)": "Quarterly (every 3 months)",
  "نصف سنوي": "Semi-annually",
  "نصف سنوي (كل 6 شهور)": "Semi-annually (every 6 months)",
  "سنوي": "Yearly",
  "كل 3 شهور": "Every 3 months",
  "كل 6 شهور": "Every 6 months",
  "نقدي": "Cash",
  "نقداً": "Cash",
  "بنكي": "Bank Transfer",
  "تحويل بنكي": "Bank Transfer",
  "شيك": "Cheque",
  "بطاقة": "Card",
  "مختلط": "Mixed",
  "فردي": "Individual",
  "مجمع": "Consolidated",
  "مجموعة": "Group",
  "كلمة المرور": "Password",
  "كلمة المرور الجديدة": "New Password",
  "تأكيد كلمة المرور": "Confirm Password",
  "إظهار كلمة المرور": "Show Password",
  "إخفاء كلمة المرور": "Hide Password",
  "تغيير الشعار": "Change Logo",
  "الشعار الحالي": "Current Logo",
  "شعار المؤسسة": "Organization Logo",
  "رفع شعار جديد": "Upload New Logo",
  "اختيار صورة أخرى": "Choose Another Image",
  "تم اختيار شعار جديد": "New logo selected",
  "يمكنك رفع صورة بصيغة PNG أو JPG": "You can upload a PNG or JPG image",
  "حجم الشعار يجب ألا يتجاوز 2 ميجابايت.": "Logo size must not exceed 2 MB.",
  "تابع بيانات الأعضاء والتزاماتهم الشهرية من مكان واحد.": "Manage members and their monthly commitments in one place.",
  "إليك ملخص الأداء المالي لمؤسستك المالية اليوم.": "Here is your organization's financial performance summary for today.",
  "متابعة جميع الدفعات والمعاملات المالية المسجلة.": "Track all recorded payments and financial transactions.",
  "تسجيل ومتابعة الإيرادات والإيصالات.": "Record and track revenues and receipts.",
  "تسجيل ومتابعة المصروفات وربطها بدليل الحسابات.": "Record and track expenses linked to the chart of accounts.",
  "مراجعة العمليات التي تمت على الأعضاء والمدفوعات والالتزامات.": "Review actions performed on members, payments, and commitments.",
  "إدارة الحسابات المالية وتصنيف الإيرادات والمصروفات.": "Manage financial accounts and classify revenues and expenses.",
  "أضف حساباً فرعياً تحت مجموعة إيرادات أو مصروفات.": "Add a sub-account under a revenue or expense group.",
  "تعذر تحميل الأعضاء": "Unable to load members",
  "تعذر تحميل المدفوعات": "Unable to load payments",
  "تعذر تحميل دليل الحسابات": "Unable to load chart of accounts",
  "تعذر تحميل سجل العمليات": "Unable to load audit logs",
  "تعذر تحميل تفاصيل العملية": "Unable to load operation details",
  "حدث خطأ غير متوقع.": "An unexpected error occurred.",
  "راجع البيانات المدخلة.": "Please review the entered information.",
  "يرجى إدخال اسم المستخدم وكلمة المرور": "Please enter your username and password",
  "كلمتا المرور غير متطابقتين.": "Passwords do not match.",
  "من فضلك اختاري ملف صورة صالح.": "Please select a valid image file.",
  "اختاري صورة PNG أو JPG لتغيير الشعار": "Choose a PNG or JPG image to change the logo",
  "مسح البحث": "Clear search",
  "مسح التواريخ المختارة": "Clear selected dates",
  "تطبيق الفترة": "Apply period",
  "سابق": "Previous",
  "الصفحة التالية": "Next page",
  "الصفحة السابقة": "Previous page",
  "نسبة التحصيل": "Collection Rate",
  "نسبة التحصيل من المستحقات": "Collection rate of dues",
  "عدد الأعضاء النشطين": "Number of active members",
  "ملاحظات": "Notes",
  "ملاحظات اختيارية...": "Optional notes...",
  "أضف ملاحظة...": "Add a note...",
  "تفاصيل الإيراد": "Revenue Details",
  "تفاصيل المصروف": "Expense Details",
  "تفاصيل المستخدم": "User Details",
  "تفصيلي": "Detailed",
  "حساب رئيسي": "Parent Account",
  "حساب تفصيلي": "Detail Account",
  "حساب الإيراد": "Revenue Account",
  "حساب الإيرادات": "Revenue Accounts",
  "النقدية والبنوك": "Cash and Banks",
  "الهيكل الشجري للحسابات": "Account Tree",
  "توسيع الحسابات الفرعية": "Expand sub-accounts",
  "طي الحسابات الفرعية": "Collapse sub-accounts",
  "نوع الإيراد": "Revenue Type",
  "طريقة الدفع": "Payment Method",
  "رقم الإيصال": "Receipt Number",
  "رقم الدفعة": "Payment Number",
  "رقم العضو": "Member Number",
  "رقم الالتزام": "Commitment Number",
  "قيمة الالتزام الشهرية": "Monthly Commitment Amount",
  "قيمة الالتزام السابقة": "Previous Commitment Amount",
  "بداية الالتزام": "Commitment Start Date",
  "نهاية الالتزام": "Commitment End Date",
  "تاريخ الإغلاق": "Closing Date",
  "الإيصال المجمع يستخدم نطاق إيصالات وليس رقم إيصال فردي.": "A consolidated receipt uses a receipt range, not a single receipt number.",
  "رقم الإيصال الفردي يجب أن يكون رقمًا صحيحًا موجبًا.": "An individual receipt number must be a positive integer.",
  "يرجى إدخال رقم الإيصال": "Please enter the receipt number",
  "يرجى تحديد تاريخ الدفع": "Please select the payment date",
  "يرجى إدخال مبلغ صحيح": "Please enter a valid amount",
  "يرجى إدخال مبلغ أكبر من صفر وبحد أقصى منزلتين عشريتين": "Please enter an amount greater than zero with up to two decimal places",
  "لا يمكن تسجيل إيراد بتاريخ مستقبلي.": "Revenue cannot be recorded with a future date.",
  "يجب أن يكون مجموع النقدي والبنك مساويًا للإجمالي.": "The cash and bank amounts must add up to the total.",
  "يجب أن يساوي مجموعهما إجمالي العملية": "Their sum must equal the transaction total",
  "في حالة الدفع المختلط يجب أن يكون المبلغان النقدي والبنكي أكبر من صفر.": "For mixed payments, both cash and bank amounts must be greater than zero.",
  "تأكيد تسجيل الدفعة": "Confirm Payment",
  "توزيع الدفعة": "Payment Allocation",
  "معاينة التغيير": "Preview Change",
  "تأكيد التغيير": "Confirm Change",
  "تغيير الالتزام": "Change Commitment",
  "تم تسجيل الدفعة وتوزيعها بنجاح": "Payment recorded and allocated successfully",
  "تم تسجيل العملية بنجاح": "Transaction recorded successfully",
  "تم تحديث بيانات العضو بنجاح": "Member details updated successfully",
  "تم تحديث بيانات المؤسسة بنجاح.": "Organization details updated successfully.",
  "تم إنشاء المؤسسة والحساب الأول بنجاح.": "Organization and first account created successfully.",
  "تم إنشاء الحساب بنجاح": "Account created successfully",
  "تمت إضافة المستخدم.": "User added successfully.",
  "تم تفعيل المؤسسة.": "Organization activated.",
  "تم تعطيل المؤسسة.": "Organization deactivated.",
  "تم تفعيل المستخدم.": "User activated.",
  "تم تعطيل المستخدم.": "User deactivated.",
  "تم إلغاء العملية بنجاح.": "Transaction cancelled successfully.",
  "تعذر حفظ العملية": "Unable to save transaction",
  "تعذر حفظ الحساب": "Unable to save account",
  "تعذر حفظ بيانات العضو": "Unable to save member details",
  "تعذر تحديث بيانات المؤسسة.": "Unable to update organization details.",
  "تعذر تسجيل الدفعة": "Unable to record payment",
  "حدث خطأ أثناء تسجيل الدخول، حاول مرة أخرى.": "An error occurred while signing in. Please try again.",
  "يرجى التواصل مع مسؤول النظام لاستعادة كلمة المرور.": "Please contact the system administrator to reset your password.",
  "تسجيل دفعه": "Registering a payment",
  "تسجيل دفعة": "Registering a payment",
  "ج.م": "EGP",
  "المبالغ التي لم يتم تحصيلها": "Uncollected amounts",
  "توزيع الالتزامات": "Distribution of obligations",
  "عضو": "Member",
  "المكافئ الشهري": "Monthly equivalent",
  "نظرة عامة": "Overview",
  "المستحقات والتحصيل الشهري": "Monthly Dues and Collection",
  "آخر النشاطات": "Latest Activities",
  "أحدث المدفوعات": "Latest Payments",
  "يناير": "January",
  "فبراير": "February",
  "مارس": "March",
  "أبريل": "April",
  "مايو": "May",
  "يونيو": "June",
  "يوليو": "July",
  "أغسطس": "August",
  "سبتمبر": "September",
  "أكتوبر": "October",
  "نوفمبر": "November",
  "ديسمبر": "December",
  "دليل الأعضاء": "Members Directory",
  "تسجيل دفعه جديده": "Register a new payment",
  "تسجيل دفعة جديدة": "Register a new payment",
  "قائمة الأعضاء": "Members List",
  "أعضاء": "Members",
  "طباعة القائمة": "Print List",
  "الإجراءات": "Actions",
  "قيمة الالتزام لكل فترة": "Obligation amount per period",
  "معاملة مالية جديدة": "New financial transaction",
  "اختيار العضو": "Select member",
  "اكتب اسم العضو او رقمه": "Enter member name or ID",
  "اكتب اسم العضو أو رقمه": "Enter member name or ID",
  "المبلغ المستلم (ج.م)": "Amount received (EGP)",
  "المبلغ (ج.م)": "Amount (EGP)",
  "إجمالي المبلغ (ج.م)": "Total amount (EGP)",
  "نقدا": "Cash",
  "انستا باي": "InstaPay",
  "مثال": "Example",
  "ملاحظات (اختياري)": "Notes (Optional)",
  "سيتم توزيع المبلغ تلقائياً على الالتزامات المستحقة بواسطة النظام.": "The amount will be automatically distributed across due obligations by the system.",
  "السجل المالي": "Financial Ledger",
  "إدارة المدفوعات": "Payments Management",
  "العودة للأعضاء": "Back to Members",
  "المتبقي على الفترات المستحقة": "Remaining on due periods",
  "إجمالي المدفوعات المسجلة": "Total registered payments",
  "فترات الالتزام والسداد": "Obligation and Payment Periods",
  "سجل المدفوعات": "Payments Log",
  "عملية محملة": "Carried-over transaction",
  "مستمر": "Ongoing",
  "تم الدفع": "Paid",
  "المبلغ لكل فترة": "Amount per period",
  "تكرار الالتزام": "Obligation frequency",
  "ساري من": "Valid from",
  "ساري حتي": "Valid until",
  "ساري حتى": "Valid until",
  "تعديل الالتزام": "Edit obligation",
  "إدارة الالتزامات": "Obligations Management",
  "يبدأ تطبيق الالتزام من": "Obligation takes effect from",
  "المبلغ المدخل هو إجمالي المبلغ المستحق لكل فترة، وليس المبلغ الشهري. سيتم الاحتفاظ بسجل الالتزامات السابقة وإعادة تقييم التوزيعات المالية المتأثرة قبل التأكيد.": "The entered amount is the total amount due per period, not the monthly amount. Previous obligation history will be retained and affected financial distributions will be re-evaluated before confirmation.",
  "عضو نشط": "Active member",
  "إجمالي المبالغ المعروضة": "Total displayed amounts",
  "عدد العمليات المعروضة": "Displayed transactions count",
  "نتائج البحث": "Search results",
  "مجموع الدفعات في الصفحة الحالية": "Total payments on current page",
  "عدد العمليات في الصفحة الحالية": "Transactions count on current page",
  "عدد العمليات المطابقة للبحث": "Matching transactions count",
  "جميع العمليات المالية المسجلة": "All recorded financial transactions",
  "تاريخ بداية الالتزام": "Obligation start date",
  "إضافة حساب": "Add account",
  "اسم الحساب": "Account name",
  "الحساب الأب": "Parent account",
  "اختر مجموعة الحساب": "Select account group",
  "حساب مجموعة": "Group account",
  "يمكن استخدامه لاحقاً كحساب أب لحسابات فرعية أخرى.": "Can be used later as a parent account for other sub-accounts.",
  "ايرادات": "Revenues",
  "إيرادات": "Revenues",
  "مصروفات": "Expenses",
  "عرض الحسابات غير النشطة": "Show inactive accounts",
  "حسابات المصروفات": "Expense accounts",
  "حسابات الإيرادات": "Revenue accounts",
  "إجمالي الحسابات": "Total accounts",
  "الحسابات حسب الهيكل": "Accounts by hierarchy",
  "حساب ظاهر من": "Account visible from",
  "توسيع الكل": "Expand all",
  "طي الكل": "Collapse all",
  "تحديث": "Update",
  "حساب فرعي": "Sub-account",
  "نقديه": "Cash",
  "نقدية": "Cash",
  "بنك": "Bank",
  "تعديل الحساب": "Edit account",
  "حدّث بيانات الحساب المسموح بتعديلها.": "Update the editable account details.",
  "رقم": "Number",
  "عدد الإيرادات بالصفحة": "Revenues per page",
  "إجمالي النتائج": "Total results",
  "الصفحة الحالية": "Current page",
  "الحسابات": "Accounts",
  "الانواع": "Types",
  "الأنواع": "Types",
  "إعادة ضبط": "Reset",
  "نقديه / بنك": "Cash / Bank",
  "نقدية / بنك": "Cash / Bank",
  "نشط / غير نشط": "Active / Inactive",
  "تسجيل دفعه جديد": "Register a new payment",
  "تعديل بيانات العضو لا يغيّر الالتزام أو سجل الالتزامات": "Updating member details does not change the obligation or the obligations log",
 "التالي ": "Next",
 "السابق ": "Previous",
 "صفحة": "Page",
"من": "of",
"مثال: تبرعات": "e.g. Donations",
" إيرادات": "Income",
"نظام": "System",
  "تعديل العملية": "Edit Transaction",
  "أدخل بيانات العملية بدقة، وسيقوم النظام بإنشاء القيد المحاسبي تلقائيًا.": "Enter the transaction details accurately. The system will automatically create the accounting entry.",
  "التاريخ": "Date",
  "تصنيف المصروف": "Expense Category",
  "التصنيف الفرعي": "Subcategory",
  "نقدي + بنك": "Cash + Bank",
  "إجمالي المبلغ": "Total Amount",
  "اختياري": "Optional",
  "بداية نطاق الإيصالات": "Receipt Range Start",
  "نهاية نطاق الإيصالات": "Receipt Range End",
  "اكتب وصفًا مختصرًا للعملية...": "Enter a brief description of the transaction...",
  "سجل إيرادات": "Revenues Log",
  "النوع": "Type",
  "الإيصالات": "Receipts",
  "النوع / الإيصالات": "Type / Receipts ",
  "الإجمالي": "Total",
  "إجراءات": "Actions",
  "إيصال": "Receipt",
  "سجل": "Log",
  "التصنيفات الفرعية": "Subcategories",
  "طرق الدفع": "Payment Methods",
  "عدد المصروفات بالصفحة": "Expenses per page",
  "اختر الحساب": "Select account",
  "(اختياري)": "(Optional)",
  "اختر التصنيف الفرعي": "Select Subcategory",
  "تفاصيل العضو": "Member Details",
  "الحساب": "Account",
  "السجل المحاسبي": "Accounting Log",
  "قيد محاسبي": "Accounting entry",
  "حساب": "Account",
  "تفاصيل العملية": "Transaction Details",
  "مدين": "Debtor",
  "دائن": "Creditor",
  "إيصالات": "Receipts",
  "بيانات الإيصال": "Receipt Details",
  "عرض المؤسسات غير النشطة": "Show inactive organizations",
  "إنشاء المؤسسات وإدارة حساباتها وحالة الوصول.": "Create organizations, manage their accounts, and control access status.",
  "مؤسسة": "Organization",
  "إنشاء مؤسسة": "Create Organization",
  "أدخل بيانات المؤسسة وأنشئ أول حساب مستخدم لها.": "Enter the organization details and create its first user account.",
  "بيانات المؤسسة": "Organization Details",
  "الحساب الأول": "First Account",
  "رقم المؤسسة": "Organization ID",
  "يمكن تعديل كود المؤسسة واسمها وشعارها.": "The organization code, name, and logo can be edited.",
  "تعديل المؤسسة": "Edit Organization",
  "المؤسسات": "Organizations",
  "تفاصيل المؤسسة": "Organization Details",
  "رقم المستخدم": "User ID",
  "إعادة تعيين كلمة المرور": "Reset Password",
  "سيتم تسجيل خروج المستخدم من الجلسات الحالية.": "The user will be signed out of active sessions.",
  "تعديل اسم المستخدم": "Edit Username",
  "اسم المستخدم يجب أن يكون من 1 إلى 50 حرفاً.": "Username must be between 1 and 50 characters.",
  "أهلاً بك في عالم أمانة": "Welcome to Amanah",
  "نظام متكامل لإدارة الالتزامات المالية بثقة واحترافية": "An integrated system for managing financial commitments with confidence and professionalism",
  "لوحة أمانة المالية": "Amanah Finance Portal",
  "مرحباً بعودتك": "Welcome Back",
  "سجل الدخول للوصول إلى لوحة التحكم": "Sign in to access your dashboard",
  "تغيير اللغة": "Change language",
  "أدخل اسم المستخدم": "Enter your username",
  "تذكرني": "Remember me",
  "نسيت كلمة المرور؟": "Forgot password?",
  "ليس لديك حساب؟ تواصل مع مسؤول النظام لإنشاء حساب.": "Don't have an account? Contact your system administrator to create one.",
"يرجى اختيار تاريخ واحد على الأقل": "Please select at least one date",
"تاريخ البداية يجب أن يكون قبل تاريخ النهاية": "Start date must be before end date",
  "تم تحديث الحساب بنجاح": "Account updated successfully",
  "تعذر تحميل تفاصيل الحساب": "Failed to load account details",
  "لا يمكن إلغاء تفعيل حساب نظام أو حساب النقدية/البنك الثابت.": "System accounts and protected cash/bank accounts cannot be deactivated.",
  "هل أنت متأكد من إلغاء تفعيل الحساب": "Are you sure you want to deactivate this account?",
  "تم إلغاء تفعيل الحساب. لم يتم حذفه نهائياً.": "Account deactivated successfully. It was not permanently deleted.",
  "الحساب غير نشط بالفعل.": "Account is already inactive.",
  "تعذر إلغاء تفعيل الحساب": "Failed to deactivate account",
  "هل تريد إعادة تفعيل الحساب": "Do you want to reactivate this account?",
  "تمت إعادة تفعيل الحساب بنجاح.": "Account reactivated successfully.",
  "تعذر إعادة تفعيل الحساب": "Failed to reactivate account",
  "يرجى اختيار عضو صحيح": "Please select a valid member.",
  "تم تحديث حالة المستخدم.": "User status updated successfully.",
  "تم تحديث بيانات المؤسسة": "Organization details updated.",
  "تم تحديث اسم المستخدم": "Username updated.",
  "تم تغيير كلمة المرور وإبطال الجلسات الحالية": "Password changed and active sessions revoked.",
  "لا يوجد التزام حالي لتعديله": "There is no active commitment to edit.",
  "تم إعداد معاينة التغيير المالي": "Financial change preview prepared successfully.",
  "تعذر معاينة تغيير الالتزام": "Failed to preview commitment change.",
  "تم تحديث الالتزام وإعادة توزيع المدفوعات بنجاح": "Commitment updated and payments successfully reallocated.",
  "تغيرت البيانات بعد المعاينة. يرجى إجراء معاينة جديدة ومراجعتها.": "The data changed after the preview. Please generate and review a new preview.",
  "تعذر تأكيد تغيير الالتزام": "Failed to confirm commitment change.",
  "تم إعادة فتح العضو بنجاح": "Member reopened successfully.",
  "تعذر إعادة فتح العضو": "Failed to reopen member.",
  "تعذر تحميل تفاصيل العضو": "Failed to load member details.",
  "أدخل مبلغًا صحيحًا بحد أقصى منزلتين عشريتين": "Enter a valid amount with up to two decimal places.",
  "قيمة الالتزام غير صحيحة": "Invalid obligation amount",
  "تم إضافة العضو والالتزام الأول بنجاح": "Member and initial commitment added successfully",
  "تم إغلاق العضو بنجاح": "Member closed successfully",
  "تم إعادة تفعيل العضو بنجاح": "Member reactivated successfully",
  "تعذر تحديث حالة العضو": "Failed to update member status",
  "تم تحديث الدفعة وإعادة تحميل التوزيعات بنجاح": "Batch updated and allocations reloaded successfully.",
  "تم حذف الدفعة بنجاح": "Batch deleted successfully.",
    "تعذر تحميل تواريخ بداية الالتزام": "Failed to load commitment start dates",
  "تعذر تحميل تفاصيل الدفعة": "Failed to load payment details",
  "تعذر تحديث الدفعة": "Failed to update payment",
  "تعذر حذف الدفعة": "Failed to delete payment",
   "الأحدث أولاً": "Newest First",
  "الاسم: أ - ي": "Name: A - Z",
  "الاسم: ي - أ": "Name: Z - A",
  "هل أنت متأكد من إغلاق العضو": "Are you sure you want to close member",
  "هل أنت متأكد من إعادة تفعيل العضو": "Are you sure you want to reactivate member",
   "هل أنت متأكد من ": "Are you sure you want to",
    "إعادة تفعيل" : "reactivate" ,
   " العضو " : "the member " , 


}

type LanguageContextValue = {
  language: Language;
  isArabic: boolean;
  toggleLanguage: () => void;
  setLanguage: (language: Language) => void;
  t: (value: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const reverseTranslations = Object.fromEntries(
  Object.entries(translations).map(([ar, en]) => [en, ar]),
) as Record<string, string>;

function translate(value: string, language: Language) {
  const normalized = value.trim();
  if (!normalized) return value;
  const translated = language === "en"
    ? translations[normalized]
    : reverseTranslations[normalized];
  const leading = value.match(/^\\s*/)?.[0] ?? "";
  const trailing = value.match(/\\s*$/)?.[0] ?? "";

  if (!translated) {
    // Also translate currency suffixes inside dynamic amount strings.
    const currencyTranslated = language === "en"
      ? normalized.replace(/ج\.م/g, "EGP")
      : normalized.replace(/\bEGP\b/g, "ج.م");
    return currencyTranslated === normalized
      ? value
      : `${leading}${currencyTranslated}${trailing}`;
  }

  return `${leading}${translated}${trailing}`;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      return localStorage.getItem("amanah-language") === "en" ? "en" : "ar";
    } catch {
      return "ar";
    }
  });

  const setLanguage = (next: Language) => setLanguageState(next);
  const toggleLanguage = () =>
    setLanguageState((current) => current === "ar" ? "en" : "ar");

  useEffect(() => {
    try { localStorage.setItem("amanah-language", language); } catch { /* storage may be unavailable */ }
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.setAttribute("data-language", language);

    // Translate exact UI labels, placeholders, accessible labels and titles.
    // A MutationObserver also handles content rendered later by routes/modals/API states.
    const translateElement = (root: Node) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || ["SCRIPT", "STYLE", "TEXTAREA", "INPUT"].includes(parent.tagName)) continue;
        const original = node.nodeValue ?? "";
        const next = translate(original, language);
        if (next !== original) node.nodeValue = next;
      }
      const elements = root instanceof Element
        ? [root, ...Array.from(root.querySelectorAll("*"))]
        : [];
      for (const element of elements) {
        const attrs = ["placeholder", "title", "aria-label"];
        for (const attr of attrs) {
          const value = element.getAttribute(attr);
          if (value) {
            const next = translate(value, language);
            if (next !== value) element.setAttribute(attr, next);
          }
        }
      }
    };

    translateElement(document.body);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData" && record.target.parentNode) {
          const value = record.target.nodeValue ?? "";
          const next = translate(value, language);
          if (next !== value) record.target.nodeValue = next;
        }
        record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const value = node.nodeValue ?? "";
            const next = translate(value, language);
            if (next !== value) node.nodeValue = next;
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            translateElement(node);
          }
        });
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);

  const value = useMemo(() => ({
    language,
    isArabic: language === "ar",
    toggleLanguage,
    setLanguage,
    t: (text: string) => translate(text, language),
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
