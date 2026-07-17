import { json } from "./api-response.js";

const constantTimeEqual = (left, right) => {
  const leftValue = String(left || "");
  const rightValue = String(right || "");
  const length = Math.max(leftValue.length, rightValue.length);
  let difference = leftValue.length ^ rightValue.length;

  for (let index = 0; index < length; index += 1) {
    difference |= (leftValue.charCodeAt(index) || 0) ^ (rightValue.charCodeAt(index) || 0);
  }

  return difference === 0;
};

export const validateAdminRequest = (context) => {
  const configuredKey = String(context?.env?.ADMIN_API_KEY || "").trim();

  if (!configuredKey) {
    return json({
      ok: false,
      message: "Admin API key is not configured"
    }, { status: 503 });
  }

  const requestKey = String(context?.request?.headers?.get("x-admin-key") || "").trim();

  if (!requestKey || !constantTimeEqual(requestKey, configuredKey)) {
    return json({
      ok: false,
      message: "Unauthorized"
    }, { status: 401 });
  }

  return null;
};
