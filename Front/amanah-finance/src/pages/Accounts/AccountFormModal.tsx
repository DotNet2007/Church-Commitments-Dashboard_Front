
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import type { AccountRecord } from "../../services/api/accountsApi";
import { useLanguage } from "../../context/LanguageContext";

export interface AccountFormValues {
  name: string;
  parentId: string;
  isGroup: boolean;
}

export default function AccountFormModal({
  account,
  accounts,
  saving,
  onClose,
  onSubmit,
}: {
  account: AccountRecord | null;
  accounts: AccountRecord[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: AccountFormValues) => void;
}) {
  const { language } = useLanguage();

  const isEnglish = language === "en";
  const direction = isEnglish ? "ltr" : "rtl";
  const alignment = isEnglish ? "left" : "right";

  const [name, setName] = useState(account?.AccountName ?? "");
  const [parentId, setParentId] = useState(
    account?.ParentAccountId ? String(account.ParentAccountId) : "",
  );
  const [isGroup, setIsGroup] = useState(account?.IsGroup ?? false);
  const [validation, setValidation] = useState("");

  const parentOptions = useMemo(
    () =>
      accounts.filter(
        (item) =>
          item.IsActive &&
          item.IsGroup &&
          (item.AccountType === "INCOME" ||
            item.AccountType === "EXPENSE") &&
          (!account || item.AccountType === account.AccountType) &&
          item.Id !== account?.Id,
      ),
    [accounts, account],
  );

  const protectedAccount = Boolean(account?.IsSystemAccount);

  const canChangeParent =
    !account ||
    !["1001", "1004"].includes(account.AccountCode);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setValidation(
        isEnglish ? "Account name is required." : "اسم الحساب مطلوب.",
      );
      return;
    }

    if (name.trim().length > 150) {
      setValidation(
        isEnglish
          ? "Account name must not exceed 150 characters."
          : "اسم الحساب يجب ألا يتجاوز 150 حرفاً.",
      );
      return;
    }

    if (!account && !parentId) {
      setValidation(
        isEnglish ? "Please select a parent account." : "اختر الحساب الأب.",
      );
      return;
    }

    setValidation("");
    onSubmit({ name: name.trim(), parentId, isGroup });
  };

  return (
    <div
      className="account-modal-backdrop"
      role="presentation"
      dir={direction}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        className="account-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-form-title"
        dir={direction}
        style={{ direction, textAlign: alignment }}
      >
        <div
          className="account-modal-heading"
          style={{ direction, textAlign: alignment }}
        >
          <div>
            <span className="eyebrow">
              {isEnglish ? "Chart of Accounts" : "دليل الحسابات"}
            </span>

            <h2 id="account-form-title">
              {account
                ? isEnglish
                  ? "Edit Account"
                  : "تعديل الحساب"
                : isEnglish
                  ? "Add New Account"
                  : "إضافة حساب جديد"}
            </h2>

            <p>
              {account
                ? isEnglish
                  ? "Update the account information that can be edited."
                  : "حدّث بيانات الحساب المسموح بتعديلها."
                : isEnglish
                  ? "Add a sub-account under an income or expense group."
                  : "أضف حساباً فرعياً تحت مجموعة إيرادات أو مصروفات."}
            </p>
          </div>

          <button
            className="account-close"
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={isEnglish ? "Close" : "إغلاق"}
          >
            <X size={18} />
          </button>
        </div>

        {protectedAccount ? (
          <div
            className="account-protected-notice"
            style={{ textAlign: alignment }}
          >
            {isEnglish
              ? "This is a system account and cannot be modified through the API."
              : "هذا حساب نظام، ولا يسمح الـ API بتعديله."}
          </div>
        ) : (
          <form onSubmit={submit}>
         <label
  className="account-field"
  style={{ textAlign: alignment }}
>
  <span>
    {isEnglish ? "Account Name" : "اسم الحساب"} <b>*</b>
  </span>

  <input
    key={language}
    value={name}
    onChange={(event) => setName(event.target.value)}
    maxLength={150}
    autoFocus
    dir={direction}
    style={{ textAlign: alignment }}
    placeholder={
      isEnglish
        ? "e.g. Donations"
        : "مثال: تبرعات"
    }
  />

  <small>{name.length}/150</small>
</label>

            <label
              className="account-field"
              style={{ textAlign: alignment }}
            >
              <span>
                {isEnglish ? "Parent Account" : "الحساب الأب"}{" "}
                {!account && <b>*</b>}
              </span>

              <select
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
                disabled={!canChangeParent}
                dir={direction}
                style={{ textAlign: alignment }}
              >
                <option value="">
                  {isEnglish
                    ? "Select account group"
                    : "اختر مجموعة الحساب"}
                </option>

                {parentOptions.map((parent) => (
                  <option key={parent.Id} value={parent.Id}>
                    {parent.AccountCode} — {parent.AccountName} (
                    {parent.AccountType === "INCOME"
                      ? isEnglish
                        ? "Income"
                        : "إيرادات"
                      : isEnglish
                        ? "Expenses"
                        : "مصروفات"}
                    )
                  </option>
                ))}
              </select>

              {parentOptions.length === 0 && (
                <small>
                  {isEnglish
                    ? "No active income or expense groups are available."
                    : "لا توجد مجموعات إيرادات أو مصروفات نشطة متاحة."}
                </small>
              )}
            </label>

            <label
              className="account-checkbox-field"
              style={{ direction, textAlign: alignment }}
            >
              <input
                type="checkbox"
                checked={isGroup}
                onChange={(event) => setIsGroup(event.target.checked)}
              />

              <span>
                <strong>
                  {isEnglish ? "Group Account" : "حساب مجموعة"}
                </strong>

                <small>
                  {isEnglish
                    ? "It can be used later as a parent account for other sub-accounts."
                    : "يمكن استخدامه لاحقاً كحساب أب لحسابات فرعية أخرى."}
                </small>
              </span>
            </label>

            {validation && (
              <p className="account-form-error">{validation}</p>
            )}

            <div
              className="account-modal-actions"
              style={{
                direction,
                display: "flex",
                justifyContent: "flex-end",
                gap: "12px",
              }}
            >
               <button
                className="button button-primary"
                type="submit"
                disabled={
                  saving ||
                  (!account && parentOptions.length === 0)
                }
              >
                {saving
                  ? isEnglish
                    ? "Saving..."
                    : "جارٍ الحفظ..."
                  : account
                    ? isEnglish
                      ? "Save Changes"
                      : "حفظ التعديلات"
                    : isEnglish
                      ? "Create Account"
                      : "إنشاء الحساب"}
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={onClose}
                disabled={saving}
              >
                {isEnglish ? "Cancel" : "إلغاء"}
              </button>

             
            </div>
          </form>
        )}

        {protectedAccount && (
          <div
            className="account-modal-actions"
            style={{
              direction,
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              className="button button-secondary"
              type="button"
              onClick={onClose}
            >
              {isEnglish ? "Close" : "إغلاق"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
