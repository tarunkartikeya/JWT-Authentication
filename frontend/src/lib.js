export const apibaseurl = "http://localhost:8000";
export const imgurl = import.meta.env.BASE_URL;

export const defaultRoles = [
    { role: 1, rolename: "User" },
    { role: 2, rolename: "Manager" },
    { role: 3, rolename: "Admin" }
];

export function normalizeRoleName(rolename)
{
    return String(rolename || "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function normalizeRoles(roles)
{
    if(!Array.isArray(roles))
        return [];

    return roles
        .map((role)=>({
            role: Number(role.role || role.rid || role.id),
            rolename: role.rolename || role.roleName || role.name
        }))
        .filter((role)=>role.role && role.rolename);
}

export function mergeRoles(existingRoles, newRoles)
{
    const roleMap = new Map(existingRoles.map((role)=>[Number(role.role), role]));
    newRoles.forEach((role)=>{
        const existingRole = Array.from(roleMap.values()).find((item)=>normalizeRoleName(item.rolename) === normalizeRoleName(role.rolename));
        const roleId = Number(existingRole?.role || role.role);
        roleMap.set(roleId, {...roleMap.get(roleId), ...role, role: roleId});
    });
    return Array.from(roleMap.values());
}

export function getJwtPayload(token)
{
    try{
        const payload = token.split(".")[1];
        if(!payload)
            return {};

        const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=");
        return JSON.parse(atob(normalizedPayload));
    }catch{
        return {};
    }
}

export function callApi(reqMethod, apiUrl, jsonData, formData, responseHandler, jwtToken = "")
{
    const headers = { "Accept": "application/json" };
    if (jsonData) headers["Content-Type"] = "application/json";
    if (jwtToken) headers["Token"] = jwtToken;

    const options = {
        method: reqMethod, 
        headers: headers, 
        body: jsonData ? JSON.stringify(jsonData) : formData ? formData : undefined
    };

    fetch(apiUrl, options)
        .then(async (res) => {
            const text = await res.text();
            try {
                return text ? JSON.parse(text) : {};
            } catch {
                return { code: res.status, message: res.status === 404 ? "Requested service is not available." : text || "Server returned an invalid response" };
            }
        })
        .then((data) => responseHandler(data))
        .catch(() => responseHandler({code: 0, message: "Backend is not reachable. Please start Spring Boot on port 8000."}));
}
