import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Home.css';
import { apibaseurl, callApi, defaultRoles, getJwtPayload, imgurl, mergeRoles, normalizeRoleName, normalizeRoles } from '../lib';
import ProgressBar from './ProgressBar';

gsap.registerPlugin(ScrollTrigger);

const defaultSideMenus = [
    { mid: 1, menu: "Dashboard", icon: "dashboard.png" },
    { mid: 2, menu: "My Task", icon: "mytask.png" },
    { mid: 3, menu: "Task Manager", icon: "taskmanager.png" },
    { mid: 4, menu: "User Manager", icon: "usermanager.png" },
    { mid: 5, menu: "My Profile", icon: "myprofile.png" }
];

const defaultMenus = [
    ...defaultSideMenus,
    { mid: 6, menu: "Role Manager", icon: "dashboard.png" }
];

function getMenuScreen(menu){
    if(menu === "Role Manager" || menu === "Roles")
        return "Roles";
    return menu;
}

function normalizeMenus(menus){
    if(!Array.isArray(menus))
        return [];

    return menus
        .map((menu)=>({
            mid: menu.mid,
            menu: menu.menu || menu.menuname,
            icon: menu.icon || "dashboard.png"
        }))
        .filter((menu)=>menu.mid && menu.menu);
}

function mergeMenus(existingMenus, newMenus){
    const menuMap = new Map(existingMenus.map((menu)=>[Number(menu.mid), menu]));
    newMenus.forEach((menu)=>menuMap.set(Number(menu.mid), {...menuMap.get(Number(menu.mid)), ...menu}));
    return Array.from(menuMap.values());
}

const pageVariants = {
    initial: { opacity: 0, y: 42, scale: 1.02 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
    exit: { opacity: 0, y: -24, scale: 0.96, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }
};

function CustomHomeCursor(){
    const cursorRef = useRef(null);

    useEffect(()=>{
        const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        const target = { x: pos.x, y: pos.y };
        let raf;

        const move = (e)=>{
            target.x = e.clientX;
            target.y = e.clientY;
        };
        const expand = ()=>cursorRef.current?.classList.add("expanded");
        const shrink = ()=>cursorRef.current?.classList.remove("expanded");
        const boundElements = new WeakSet();
        const bindInteractive = ()=>{
            document.querySelectorAll(".home button, .home a, .home input, .home select, .home .nav-link, .home .map-right label").forEach((el)=>{
                if(boundElements.has(el))
                    return;
                boundElements.add(el);
                el.addEventListener("mouseenter", expand);
                el.addEventListener("mouseleave", shrink);
            });
        };
        const loop = ()=>{
            pos.x += (target.x - pos.x) * 0.12;
            pos.y += (target.y - pos.y) * 0.12;
            if(cursorRef.current)
                cursorRef.current.style.transform = `translate(${pos.x - 4}px, ${pos.y - 4}px)`;
            raf = requestAnimationFrame(loop);
        };

        window.addEventListener("pointermove", move);
        bindInteractive();
        raf = requestAnimationFrame(loop);
        const observer = new MutationObserver(bindInteractive);
        observer.observe(document.body, { childList: true, subtree: true });

        return ()=>{
            window.removeEventListener("pointermove", move);
            cancelAnimationFrame(raf);
            observer.disconnect();
        };
    }, []);

    return <div ref={cursorRef} className="home-custom-cursor" />;
}

function TopTransitionBar({ activeMenu }){
    return <motion.div key={activeMenu} className="home-transition-bar" initial={{ width: "0%", opacity: 1 }} animate={{ width: ["0%", "60%", "85%", "100%"], opacity: [1, 1, 1, 0] }} transition={{ duration: 0.85, times: [0, 0.12, 0.72, 1], ease: "easeOut" }} />;
}

function CountUpNumber({ value }){
    const ref = useRef(null);
    const [count, setCount] = useState(0);

    useEffect(()=>{
        const target = Number(value) || 0;
        const observer = new IntersectionObserver(([entry])=>{
            if(!entry.isIntersecting)
                return;
            observer.disconnect();
            const start = performance.now();
            const tick = (now)=>{
                const progress = Math.min((now - start) / 1200, 1);
                const eased = 1 - Math.pow(1 - progress, 4);
                setCount(Math.floor(eased * target));
                if(progress < 1)
                    requestAnimationFrame(tick);
                else
                    setCount(target);
            };
            requestAnimationFrame(tick);
        }, { threshold: 0.35 });
        if(ref.current)
            observer.observe(ref.current);
        return ()=>observer.disconnect();
    }, [value]);

    return <span ref={ref}>{count}</span>;
}

function getSavedSignupProfile(){
    try{
        return JSON.parse(localStorage.getItem("signupProfile") || "{}");
    }catch{
        return {};
    }
}

const Home = () => {
    const homeRef = useRef(null);
    const [fullname, setFullname] = useState("");
    const [isProgress, setIsProgress] = useState("");
    const [activeMenu, setActiveMenu] = useState("Dashboard");
    const [isScrolled, setIsScrolled] = useState(false);
    const [users, setUsers] = useState([]);
    const [usersMessage, setUsersMessage] = useState("");
    const [roleName, setRoleName] = useState("");
    const [menuName, setMenuName] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedMenus, setSelectedMenus] = useState([]);
    const [progressMode, setProgressMode] = useState("spinner");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [sideMenus, setSideMenus] = useState(defaultSideMenus);
    const [roleOptions, setRoleOptions] = useState(defaultRoles);
    const [menuOptions, setMenuOptions] = useState(defaultMenus);
    const [taskForm, setTaskForm] = useState({
        taskName: "",
        taskDescription: "",
        assignedBy: "",
        assignedTo: "",
        status: "Not Started",
        priority: "Medium",
        dueDate: "",
        remarks: ""
    });
    const [tasks, setTasks] = useState([]);
    const [profileData, setProfileData] = useState({
        id: "",
        fullname: "",
        email: "",
        phone: ""
    });
    const [profileForm, setProfileForm] = useState({
        fullname: "",
        email: "",
        phone: ""
    });
    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const loadUinfo = useCallback((res)=>{
        setIsProgress(false);
        if(res.code != 200)
            return;
        setFullname(res.fullname);
        setProfileData((prev)=>({
            ...prev,
            id: res.id || res.uid || res.userId || prev.id,
            fullname: res.fullname || prev.fullname,
            email: res.email || prev.email,
            phone: res.phone || prev.phone
        }));
        setProfileForm((prev)=>({
            ...prev,
            fullname: res.fullname || prev.fullname,
            email: res.email || prev.email,
            phone: res.phone || prev.phone
        }));

        const menus = normalizeMenus(res.menulist);
        if(menus.length > 0){
            setSideMenus(menus);
            setMenuOptions((prev)=>mergeMenus(prev, menus));

            setActiveMenu((currentActive)=>{
                const activeExists = menus.some((menu)=>getMenuScreen(menu.menu) === currentActive);
                return activeExists ? currentActive : getMenuScreen(menus[0].menu);
            });
        }
    }, []);

    const loadRoles = useCallback((res)=>{
        const roles = normalizeRoles(Array.isArray(res) ? res : res.roles || res.rolelist || res.data);
        if(roles.length > 0)
            setRoleOptions((prev)=>mergeRoles(prev, roles));
    }, []);

    const loadMenus = useCallback((res)=>{
        const menus = normalizeMenus(Array.isArray(res) ? res : res.menus || res.menulist || res.data);
        if(menus.length > 0)
            setMenuOptions((prev)=>mergeMenus(prev, menus));
    }, []);

    const loadUsers = useCallback((res)=>{
        setIsProgress(false);
        if(res.code && res.code !== 200){
            setUsers([]);
            setUsersMessage(res.message || "Unable to load users");
            return;
        }

        const userList = Array.isArray(res) ? res : res.users || res.data || [];
        setUsers(userList.map((user)=>({
            id: user.id || user.uid || user.userId,
            fullname: user.fullname || "",
            phone: user.phone || "",
            email: user.email || "",
            role: Number(user.role || 0),
            status: Number(user.status || 0)
        })));
        setUsersMessage(userList.length === 0 ? "No users found in the database." : "");
    }, []);

    const loadTasks = useCallback((res)=>{
        setIsProgress(false);
        if(res.code && res.code !== 200){
            alert(res.message || "Unable to load tasks");
            return;
        }

        const taskList = Array.isArray(res) ? res : res.tasks || res.data || [];
        setTasks(taskList.map((task)=>({
            id: task.id,
            taskId: task.taskId || `TASK-${String(task.id).padStart(3, "0")}`,
            taskName: task.taskName || "",
            taskDescription: task.taskDescription || "",
            assignedBy: task.assignedBy ?? task.assignedById ?? task.assignedByUserId ?? "",
            assignedTo: task.assignedTo ?? task.assignedToId ?? task.assignedToUserId ?? "",
            status: task.status || "Not Started",
            priority: task.priority || "Medium",
            dueDate: task.dueDate || "",
            dateAssigned: task.dateAssigned || task.createdOn || "-",
            remarks: task.remarks || "No remarks added",
            createdOn: task.createdOn || "-"
        })));
    }, []);

    useEffect(()=>{
        const token = localStorage.getItem("token");
        if(!token)
            logout();
        else{
            Promise.resolve().then(() => {
                const payload = getJwtPayload(token);
                const savedSignupProfile = getSavedSignupProfile();
                const email = payload.username || payload.email || localStorage.getItem("loginEmail") || savedSignupProfile.email || "";
                const nextProfile = {
                    fullname: savedSignupProfile.email === email ? savedSignupProfile.fullname || "" : "",
                    email,
                    phone: savedSignupProfile.email === email ? savedSignupProfile.phone || "" : ""
                };
                setProfileData(nextProfile);
                setProfileForm(nextProfile);
                setIsProgress(true);
                callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, token);
                callApi("GET", apibaseurl + "/roles", null, null, loadRoles, token);
                callApi("GET", apibaseurl + "/menus", null, null, loadMenus, token);
            });
        }
    }, [loadMenus, loadRoles, loadUinfo]);

    useEffect(()=>{
        if(activeMenu === "User Manager")
            callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, localStorage.getItem("token") || "");
        if(activeMenu === "Task Manager" || activeMenu === "My Task"){
            Promise.resolve().then(()=>{
                setIsProgress(true);
                callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, localStorage.getItem("token") || "");
                callApi("GET", apibaseurl + "/taskservice/listtask", null, null, loadTasks, localStorage.getItem("token") || "");
            });
        }
    }, [activeMenu, loadTasks, loadUsers]);

    useEffect(()=>{
        const onScroll = ()=>{
            setIsScrolled(window.scrollY > 18);
        };
        const onPointerMove = (e)=>{
            if(!homeRef.current)
                return;
            homeRef.current.style.setProperty("--mx", `${(e.clientX / window.innerWidth) * 100}%`);
            homeRef.current.style.setProperty("--my", `${(e.clientY / window.innerHeight) * 100}%`);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("pointermove", onPointerMove);
        onScroll();
        return ()=>{
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("pointermove", onPointerMove);
        };
    }, []);

    useGSAP(()=>{
        const ctx = gsap.context(()=>{
            gsap.utils.toArray(".cinematic-reveal").forEach((element, index)=>{
                gsap.fromTo(element, {
                    autoAlpha: 0,
                    y: 38,
                    scale: 0.985
                }, {
                    autoAlpha: 1,
                    y: 0,
                    scale: 1,
                    duration: 1.05,
                    delay: index * 0.06,
                    ease: "power4.out",
                    scrollTrigger: {
                        trigger: element,
                        start: "top 82%",
                        once: true
                    }
                });
            });
            gsap.to(".ambient-orb", {
                xPercent: 8,
                yPercent: -6,
                duration: 8,
                yoyo: true,
                repeat: -1,
                ease: "sine.inOut"
            });
        }, homeRef);
        return ()=>ctx.revert();
    }, { dependencies: [activeMenu, tasks.length, users.length, roleOptions.length, menuOptions.length], scope: homeRef });

    function getToken(){
        return localStorage.getItem("token") || "";
    }

    function logout(){
        localStorage.clear();
        window.location.replace("/");
    }

    function getRoleLabel(roleId){
        return roleOptions.find((role)=>Number(role.role) === Number(roleId))?.rolename || `Role ${roleId || "-"}`;
    }

    function normalizeUserValue(value){
        return String(value || "").trim().toLowerCase();
    }

    function getUserValue(user){
        return String(user.id || user.email || user.fullname || "");
    }

    function getUserOptionLabel(user){
        if(user.fullname && user.email)
            return `${user.fullname} (${user.email})`;
        return user.fullname || user.email || `User ${user.id || "-"}`;
    }

    function findMappedUser(value){
        const normalizedValue = normalizeUserValue(value);
        if(!normalizedValue)
            return null;

        return users.find((user)=>[
            user.id,
            user.email,
            user.fullname,
            user.phone
        ].some((item)=>normalizeUserValue(item) === normalizedValue)) || null;
    }

    function getUserDisplayName(value){
        const mappedUser = findMappedUser(value);
        if(mappedUser)
            return mappedUser.fullname || mappedUser.email || `User ${mappedUser.id}`;
        return value || "-";
    }

    function renderUserOptions(selectedValue){
        const selectedUser = findMappedUser(selectedValue);
        const hasUnmappedValue = selectedValue && !selectedUser;

        return (
            <>
                {hasUnmappedValue && <option value={selectedValue}>{selectedValue}</option>}
                {users.map((user)=>(
                    <option key={getUserValue(user)} value={getUserValue(user)}>{getUserOptionLabel(user)}</option>
                ))}
            </>
        );
    }

    function handleTaskInput(e){
        const {name, value} = e.target;
        setTaskForm({...taskForm, [name]: value});
    }

    function addTask(){
        const taskName = taskForm.taskName.trim();
        const taskDescription = taskForm.taskDescription.trim();
        const assignedBy = taskForm.assignedBy.trim();
        const assignedTo = taskForm.assignedTo.trim();
        const remarks = taskForm.remarks.trim();

        if(taskName === "" || taskDescription === "" || assignedBy === "" || assignedTo === ""){
            alert("Enter task name, task description, assigned by, and assigned to");
            return;
        }

        setIsProgress(true);
        const today = new Date().toLocaleDateString();
        callApi("POST", apibaseurl + "/taskservice/addtask", {
            taskName,
            taskDescription,
            assignedBy,
            assignedTo,
            status: taskForm.status,
            priority: taskForm.priority,
            dueDate: taskForm.dueDate,
            dateAssigned: today,
            remarks: remarks || "No remarks added",
            createdOn: today
        }, null, addTaskResponse, getToken());
    }

    function addTaskResponse(res){
        setIsProgress(false);
        if(res.code !== 200){
            alert(res.message || "Task could not be added");
            return;
        }

        setTaskForm({
            taskName: "",
            taskDescription: "",
            assignedBy: "",
            assignedTo: "",
            status: "Not Started",
            priority: "Medium",
            dueDate: "",
            remarks: ""
        });
        setIsProgress(true);
        callApi("GET", apibaseurl + "/taskservice/listtask", null, null, loadTasks, getToken());
    }

    function deleteTask(taskId){
        setIsProgress(true);
        callApi("DELETE", apibaseurl + `/taskservice/deletetask/${taskId}`, null, null, deleteTaskResponse, getToken());
    }

    function deleteTaskResponse(res){
        setIsProgress(false);
        if(res.code !== 200){
            alert(res.message || "Task could not be deleted");
            return;
        }

        setTasks((prev)=>prev.filter((task)=>Number(task.id) !== Number(res.id)));
    }

    function loadUserManager(){
        setIsProgress(true);
        setUsersMessage("");
        callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, getToken());
    }

    function addRole(){
        const trimmedRoleName = roleName.trim();
        if(trimmedRoleName === ""){
            alert("Enter role name");
            return;
        }
        if(roleOptions.some((role)=>normalizeRoleName(role.rolename) === normalizeRoleName(trimmedRoleName))){
            alert(`${trimmedRoleName} role already exists`);
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/roles", {rolename: trimmedRoleName}, null, addRoleResponse, getToken());
    }

    function addRoleResponse(res){
        setIsProgress(false);
        if(res.code === 200 || res.role){
            const newRole = normalizeRoles([{...res, rolename: res.rolename || roleName.trim()}])[0];
            if(newRole?.role){
                if(roleOptions.some((role)=>normalizeRoleName(role.rolename) === normalizeRoleName(newRole.rolename))){
                    alert(`${newRole.rolename} role already exists`);
                    return;
                }
                setRoleOptions((prev)=>mergeRoles(prev, [newRole]));
                setSelectedRole(String(newRole.role));
            }
            alert(res.message || "Role added successfully");
            setRoleName("");
        }else{
            alert(res.message || "Role could not be added");
        }
    }

    function removeRole(){
        const roleFromName = roleOptions.find((role)=>role.rolename.toLowerCase() === roleName.trim().toLowerCase());
        const roleToDelete = roleFromName?.role || Number(selectedRole);

        if(!roleToDelete){
            alert("Enter a role name or select a role to remove");
            return;
        }
        if(defaultRoles.some((role)=>Number(role.role) === Number(roleToDelete))){
            alert("Default roles cannot be removed");
            return;
        }
        if(!confirm("Remove this role and its menu mappings from the database?"))
            return;

        setIsProgress(true);
        callApi("DELETE", apibaseurl + "/roles", {role: Number(roleToDelete)}, null, removeRoleResponse, getToken());
    }

    function removeRoleResponse(res){
        setIsProgress(false);
        alert(res.message || "Role removed successfully");
        if(res.code === 200){
            const removedRole = Number(res.role || selectedRole || roleOptions.find((role)=>role.rolename.toLowerCase() === roleName.trim().toLowerCase())?.role);
            setRoleOptions((prev)=>prev.filter((role)=>Number(role.role) !== removedRole));
            setSelectedRole("");
            setRoleName("");
        }
    }

    function addMenu(){
        if(menuName.trim() === ""){
            alert("Enter menu name");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/menus", {menuname: menuName.trim()}, null, addMenuResponse, getToken());
    }

    function addMenuResponse(res){
        setIsProgress(false);
        alert(res.message || "Menu added successfully");
        if(res.code === 200 || res.mid){
            const newMenu = { mid: Number(res.mid), menu: menuName.trim(), icon: "dashboard.png" };
            if(newMenu.mid){
                setMenuOptions((prev)=>mergeMenus(prev, [newMenu]));
                setSideMenus((prev)=>mergeMenus(prev, [newMenu]));
            }
            setMenuName("");
        }
    }

    function removeMenu(){
        const menuFromName = menuOptions.find((menu)=>menu.menu.toLowerCase() === menuName.trim().toLowerCase());
        const menuIds = menuFromName?.mid ? [Number(menuFromName.mid)] : selectedMenus;

        if(menuIds.length === 0){
            alert("Enter a menu name or select menu checkboxes to remove");
            return;
        }
        if(menuIds.some((mid)=>defaultMenus.some((menu)=>Number(menu.mid) === Number(mid)))){
            alert("Default menus cannot be removed");
            return;
        }
        if(!confirm("Remove selected menu data and related role mappings from the database?"))
            return;

        setIsProgress(true);
        callApi("DELETE", apibaseurl + "/menus", {menuIds: menuIds.map(Number)}, null, removeMenuResponse, getToken());
    }

    function removeMenuResponse(res){
        setIsProgress(false);
        alert(res.message || "Menu removed successfully");
        if(res.code === 200){
            const removedMenuIds = Array.isArray(res.menuIds) ? res.menuIds.map(Number) : selectedMenus.map(Number);
            setMenuOptions((prev)=>prev.filter((menu)=>!removedMenuIds.includes(Number(menu.mid))));
            setSideMenus((prev)=>prev.filter((menu)=>!removedMenuIds.includes(Number(menu.mid))));
            setSelectedMenus([]);
            setMenuName("");
        }
    }

    function handleMenuSelection(mid){
        setSelectedMenus((prev)=> prev.includes(mid) ? prev.filter((m)=>m !== mid) : [...prev, mid]);
    }

    function mapRoleMenus(){
        if(selectedRole === ""){
            alert("Select role");
            return;
        }
        if(selectedMenus.length === 0){
            alert("Select at least one menu");
            return;
        }
        setIsProgress(true);
        callApi("POST", apibaseurl + "/role-mappings", {role: Number(selectedRole), menuIds: selectedMenus}, null, mapRoleMenusResponse, getToken());
    }

    function mapRoleMenusResponse(res){
        setIsProgress(false);
        alert(res.message || "Role menu mapping saved successfully");
        if(res.code === 200 || Array.isArray(res)){
            setSelectedRole("");
            setSelectedMenus([]);
        }
    }

    function handlePasswordInput(e){
        const {name, value} = e.target;
        setPasswordData({...passwordData, [name]: value});
    }

    function handleProfileInput(e){
        const {name, value} = e.target;
        setProfileForm({...profileForm, [name]: value});
    }

    function saveProfileDetails(){
        if(profileForm.fullname.trim() === "" || profileForm.email.trim() === ""){
            alert("Full name and email are required");
            return;
        }

        const updatedProfile = {
            id: profileData.id,
            fullname: profileForm.fullname.trim(),
            email: profileForm.email.trim(),
            phone: profileForm.phone.trim()
        };
        setProfileData(updatedProfile);
        setFullname(updatedProfile.fullname);
        localStorage.setItem("loginEmail", updatedProfile.email);
        localStorage.setItem("signupProfile", JSON.stringify(updatedProfile));
        alert("Profile details updated");
    }

    function changePassword(){
        if(passwordData.currentPassword.trim() === "" || passwordData.newPassword.trim() === "" || passwordData.confirmPassword.trim() === ""){
            alert("Enter all password fields");
            return;
        }
        if(passwordData.newPassword !== passwordData.confirmPassword){
            alert("New password and confirm password must match");
            return;
        }

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/change-password", {
            email: profileData.email,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
        }, null, changePasswordResponse, getToken());
    }

    function changePasswordResponse(res){
        setIsProgress(false);
        alert(res.message || "Password changed successfully");
        if(res.code === 200){
            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });
        }
    }

    function previewProgress(mode){
        setProgressMode(mode);
        setIsProgress(true);
        setTimeout(()=>setIsProgress(false), 1300);
    }

    function normalizeTaskPerson(value){
        return normalizeUserValue(value);
    }

    function taskBelongsToMe(task){
        const currentUser = users.find((user)=>[
            user.id,
            user.email,
            user.fullname
        ].some((value)=>[
            profileData.id,
            fullname,
            profileData.fullname,
            profileData.email,
            localStorage.getItem("loginEmail")
        ].map(normalizeTaskPerson).filter(Boolean).includes(normalizeTaskPerson(value))));

        const currentUserValues = [
            profileData.id,
            currentUser?.id,
            currentUser?.email,
            currentUser?.fullname,
            fullname,
            profileData.fullname,
            profileData.email,
            localStorage.getItem("loginEmail")
        ].map(normalizeTaskPerson).filter(Boolean);

        const assignedBy = normalizeTaskPerson(task.assignedBy);
        const assignedTo = normalizeTaskPerson(task.assignedTo);
        return currentUserValues.some((value)=>value === assignedBy || value === assignedTo);
    }

    function statusTagClass(status){
        const normalized = String(status || "").toLowerCase().replaceAll(" ", "-");
        if(normalized === "active" || normalized === "completed" || normalized === "in-progress")
            return "tag tag--active";
        if(normalized === "urgent")
            return "tag tag--urgent";
        if(normalized === "medium" || normalized === "on-hold")
            return "tag tag--medium";
        return "tag tag--inactive";
    }

    function navigateMenu(menu){
        setActiveMenu(menu);
        setIsMenuOpen(false);
    }

    function renderContent(){
        const myTasks = tasks.filter((task)=>taskBelongsToMe(task));

        switch(activeMenu){
            case "Dashboard":
                const completedTasks = tasks.filter((task)=>String(task.status).toLowerCase() === "completed").length;
                const pendingTasks = tasks.filter((task)=>String(task.status).toLowerCase() !== "completed").length;
                const adminRoles = roleOptions.filter((role)=>normalizeRoleName(role.rolename).includes("admin")).length;
                const managerRoles = roleOptions.filter((role)=>normalizeRoleName(role.rolename).includes("manager")).length;
                const employeeRoles = Math.max(roleOptions.length - adminRoles - managerRoles, 0);
                const activeUsers = users.filter((user)=>Number(user.status) === 1).length;
                const onlineUsers = Math.max(Math.min(activeUsers, users.length), 0);
                const taskCompletion = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
                const pillarData = [
                    {
                        key: "tasks",
                        title: "Tasks",
                        kicker: "Operational load",
                        value: tasks.length,
                        stats: [
                            ["Total Tasks", tasks.length],
                            ["Completed Tasks", completedTasks],
                            ["Pending Tasks", pendingTasks]
                        ]
                    },
                    {
                        key: "roles",
                        title: "Roles",
                        kicker: "Access hierarchy",
                        value: roleOptions.length,
                        stats: [
                            ["Admin Roles", adminRoles],
                            ["Manager Roles", managerRoles],
                            ["Employee Roles", employeeRoles]
                        ]
                    },
                    {
                        key: "users",
                        title: "Users",
                        kicker: "Identity network",
                        value: users.length,
                        stats: [
                            ["Total Users", users.length],
                            ["Active Users", activeUsers],
                            ["Online Users", onlineUsers]
                        ]
                    }
                ];
                const analytics = [
                    ["Task Completion", taskCompletion, "%"],
                    ["Active Users", activeUsers, ""],
                    ["Productivity Metrics", Math.min(100, taskCompletion + activeUsers * 3), "%"],
                    ["Weekly Reports", Math.max(tasks.length, menuOptions.length), ""]
                ];
                return (
                    <div className='dashboard-panel'>
                        <section className='dashboard-cinema-hero'>
                            <div className='cinema-bg' aria-hidden='true'>
                                <span className='ambient-orb orb-one'></span>
                                <span className='ambient-orb orb-two'></span>
                                <span className='particle-field'></span>
                            </div>
                            <motion.div className='cinema-intro' initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
                                <label>AI-powered enterprise control center</label>
                                <h2>Dashboard</h2>
                                <div className='system-pulse'><span></span>Live Sync</div>
                            </motion.div>
                            <div className='pillar-stage'>
                                {pillarData.map((pillar, index)=>(
                                    <motion.div
                                        key={pillar.key}
                                        className={`cinema-pillar pillar-${pillar.key}`}
                                        initial={index === 1 ? { opacity: 0, scale: 0.74, y: 60 } : { opacity: 0, y: 130, x: index === 0 ? -44 : 44 }}
                                        animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                                        transition={{ duration: 1.2, delay: 0.32 + index * 0.18, ease: [0.16, 1, 0.3, 1] }}
                                        whileHover={{ y: -18, rotateX: 7, rotateY: index === 0 ? -7 : index === 2 ? 7 : 0, scale: 1.025 }}
                                    >
                                        <div className='pillar-glass'></div>
                                        <label>{pillar.kicker}</label>
                                        <h3>{pillar.title}</h3>
                                        <strong><CountUpNumber value={pillar.value} /></strong>
                                        <div className='pillar-lines'>
                                            {pillar.stats.map(([label, value])=>(
                                                <p key={label}><span>{label}</span><b><CountUpNumber value={value} /></b></p>
                                            ))}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                            <div className='scroll-cue'>Scroll to analyze</div>
                        </section>
                        <section className='analytics-section cinematic-reveal'>
                            <div className='section-heading'>
                                <label>Operational Analytics</label>
                                <h3>Signal layer</h3>
                            </div>
                            <div className='analytics-panels'>
                                {analytics.map(([label, value, suffix], index)=>(
                                    <div className='analytics-panel' key={label}>
                                        <span className='analytics-index'>0{index + 1}</span>
                                        <label>{label}</label>
                                        <strong><CountUpNumber value={value} />{suffix}</strong>
                                        <div className='lux-progress'><i style={{ width: `${Math.min(Number(value) || 0, 100)}%` }}></i></div>
                                    </div>
                                ))}
                            </div>
                        </section>
                        <section className='dashboard-widgets cinematic-reveal'>
                            <div className='widget-card wide-widget'>
                                <div className='widget-header'>
                                    <label>Access Flow</label>
                                    <span>Neural traffic</span>
                                </div>
                                <svg className='access-flow-chart' viewBox='0 0 640 190' role='img' aria-label='Access flow chart'>
                                    <path d='M24 142 L126 116 L226 132 L338 64 L452 92 L612 38' />
                                    <text x='24' y='172'>00</text>
                                    <text x='222' y='172'>ROLE</text>
                                    <text x='430' y='172'>MENU</text>
                                    <text x='580' y='172'>LIVE</text>
                                </svg>
                            </div>
                            <div className='widget-card activity-widget'>
                                <div className='widget-header'>
                                    <label>Activity Matrix</label>
                                    <span>Secure</span>
                                </div>
                                <div className='activity-list'>
                                    <p><b></b>Role database linked</p>
                                    <p><b></b>Menu mapping online</p>
                                    <p><b></b>JWT channel active</p>
                                </div>
                            </div>
                        </section>
                        <div className='home-marquee cinematic-reveal'><div>LIVE SYNC · ROLE DATABASE LINKED · MENU MAPPING ONLINE · JWT CHANNEL ACTIVE · ACCESS FLOW NOMINAL · LIVE SYNC · ROLE DATABASE LINKED · MENU MAPPING ONLINE · JWT CHANNEL ACTIVE · ACCESS FLOW NOMINAL ·</div></div>
                    </div>
                );
            case "My Task":
                return (
                    <div className='task-manager-content'>
                        <div className='task-manager-header'>
                            <div>
                                <label>Assigned work</label>
                                <h2>My Task</h2>
                            </div>
                        </div>
                        <div className='task-table-wrap'>
                            <table>
                                <thead>
                                    <tr>
                                        <th>S.No</th>
                                        <th>Task ID</th>
                                        <th>Task Name</th>
                                        <th>Task Description</th>
                                        <th>Assigned By</th>
                                        <th>Assigned To</th>
                                        <th>Status</th>
                                        <th>Priority</th>
                                        <th>Date Assigned</th>
                                        <th>Due Date</th>
                                        <th>Remarks</th>
                                        <th>Created On</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {myTasks.length === 0 ? (
                                        <tr>
                                            <td colSpan='12' className='empty-task-row'>No tasks assigned by you or to you yet.</td>
                                        </tr>
                                    ) : myTasks.map((task, index)=>(
                                        <tr key={task.id}>
                                            <td>{index + 1}</td>
                                            <td>{task.taskId}</td>
                                            <td>{task.taskName}</td>
                                            <td>{task.taskDescription}</td>
                                            <td>{getUserDisplayName(task.assignedBy)}</td>
                                            <td>{getUserDisplayName(task.assignedTo)}</td>
                                            <td><span className={statusTagClass(task.status)}>{task.status}</span></td>
                                            <td><span className={statusTagClass(task.priority)}>{task.priority}</span></td>
                                            <td>{task.dateAssigned}</td>
                                            <td>{task.dueDate || "-"}</td>
                                            <td>{task.remarks}</td>
                                            <td>{task.createdOn}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case "Task Manager":
                return (
                    <div className='task-manager-content'>
                        <div className='task-manager-header'>
                            <div>
                                <label>Workspace</label>
                                <h2>Task Manager</h2>
                            </div>
                        </div>
                        <div className='task-entry-panel'>
                            <input className='input' type='text' name='taskName' placeholder='Enter task name' value={taskForm.taskName} onChange={(e)=>handleTaskInput(e)} />
                            <input className='input' type='text' name='taskDescription' placeholder='Enter task description' value={taskForm.taskDescription} onChange={(e)=>handleTaskInput(e)} />
                            <select className='input' name='assignedBy' value={taskForm.assignedBy} onChange={(e)=>handleTaskInput(e)}>
                                <option value=''>Assigned by</option>
                                {renderUserOptions(taskForm.assignedBy)}
                            </select>
                            <select className='input' name='assignedTo' value={taskForm.assignedTo} onChange={(e)=>handleTaskInput(e)}>
                                <option value=''>Assigned to</option>
                                {renderUserOptions(taskForm.assignedTo)}
                            </select>
                            <select className='input' name='status' value={taskForm.status} onChange={(e)=>handleTaskInput(e)}>
                                <option value='Not Started'>Not Started</option>
                                <option value='In Progress'>In Progress</option>
                                <option value='On Hold'>On Hold</option>
                                <option value='Completed'>Completed</option>
                            </select>
                            <select className='input' name='priority' value={taskForm.priority} onChange={(e)=>handleTaskInput(e)}>
                                <option value='Low'>Low Priority</option>
                                <option value='Medium'>Medium Priority</option>
                                <option value='High'>High Priority</option>
                                <option value='Urgent'>Urgent Priority</option>
                            </select>
                            <input className='input' type='date' name='dueDate' value={taskForm.dueDate} onChange={(e)=>handleTaskInput(e)} />
                            <input className='input' type='text' name='remarks' placeholder='Status remarks' value={taskForm.remarks} onChange={(e)=>handleTaskInput(e)} />
                            <button className='btn-primary' onClick={()=>addTask()}>Add Task</button>
                        </div>
                        <div className='task-table-wrap'>
                            <table>
                                <thead>
                                    <tr>
                                        <th>S.No</th>
                                        <th>Task ID</th>
                                        <th>Task Name</th>
                                        <th>Task Description</th>
                                        <th>Assigned By</th>
                                        <th>Assigned To</th>
                                        <th>Status</th>
                                        <th>Priority</th>
                                        <th>Date Assigned</th>
                                        <th>Due Date</th>
                                        <th>Remarks</th>
                                        <th>Created On</th>
                                        <th>Delete</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tasks.length === 0 ? (
                                        <tr>
                                            <td colSpan='13' className='empty-task-row'>No tasks added yet.</td>
                                        </tr>
                                    ) : tasks.map((task, index)=>(
                                        <tr key={task.id}>
                                            <td>{index + 1}</td>
                                            <td>{task.taskId}</td>
                                            <td>{task.taskName}</td>
                                            <td>{task.taskDescription}</td>
                                            <td>{getUserDisplayName(task.assignedBy)}</td>
                                            <td>{getUserDisplayName(task.assignedTo)}</td>
                                            <td><span className={statusTagClass(task.status)}>{task.status}</span></td>
                                            <td><span className={statusTagClass(task.priority)}>{task.priority}</span></td>
                                            <td>{task.dateAssigned}</td>
                                            <td>{task.dueDate || "-"}</td>
                                            <td>{task.remarks}</td>
                                            <td>{task.createdOn}</td>
                                            <td><button className='table-delete-button' onClick={()=>deleteTask(task.id)}>Delete</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case "User Manager":
                return (
                    <div className='users-content'>
                        <div className='users-header'>
                            <div>
                                <label>Administration</label>
                                <h2>User Manager</h2>
                            </div>
                            <button className='btn-primary' onClick={()=>loadUserManager()}>Refresh</button>
                        </div>
                        {usersMessage && <div className='empty-state'>{usersMessage}</div>}
                        <div className='users-table-wrap'>
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Full Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user)=>(
                                        <tr key={user.id || user.email}>
                                            <td>{user.id}</td>
                                            <td>{user.fullname || "-"}</td>
                                            <td>{user.email || "-"}</td>
                                            <td>{user.phone || "-"}</td>
                                            <td>{getRoleLabel(user.role)}</td>
                                            <td><span className={user.status === 1 ? "tag tag--active" : "tag tag--inactive"}>{user.status === 1 ? "Active" : "Inactive"}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case "My Profile":
                return (
                    <div className='profile-content'>
                        <div className='profile-card'>
                            <div className='profile-avatar'>
                                <img src={imgurl + "user.png"} alt='' />
                            </div>
                            <div className='profile-details'>
                                <label>My Profile</label>
                                <h2>{profileData.fullname || fullname || "User"}</h2>
                                <p>{profileData.email || "Email not available"}</p>
                                <p>{profileData.phone || "Phone not added"}</p>
                            </div>
                        </div>
                        <div className='profile-edit-card'>
                            <label>Edit Profile Details</label>
                            <div className='profile-edit-grid'>
                                <input className='input' type='text' name='fullname' placeholder='Full name' value={profileForm.fullname} onChange={(e)=>handleProfileInput(e)} />
                                <input className='input' type='text' name='email' placeholder='Email address' value={profileForm.email} onChange={(e)=>handleProfileInput(e)} />
                                <input className='input' type='text' name='phone' placeholder='Mobile number' value={profileForm.phone} onChange={(e)=>handleProfileInput(e)} />
                                <button className='btn-primary' onClick={()=>saveProfileDetails()}>Save Profile</button>
                            </div>
                        </div>
                        <div className='password-card'>
                            <label>Change Password</label>
                            <div className='password-grid'>
                                <input className='input' type='password' name='currentPassword' placeholder='Current password' value={passwordData.currentPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <input className='input' type='password' name='newPassword' placeholder='New password' value={passwordData.newPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <input className='input' type='password' name='confirmPassword' placeholder='Confirm password' value={passwordData.confirmPassword} onChange={(e)=>handlePasswordInput(e)} />
                                <button className='btn-primary' onClick={()=>changePassword()}>Update Password</button>
                            </div>
                        </div>
                    </div>
                );
            case "Roles":
                return (
                    <div className='roles-content'>
                        <div className='module-hero cinematic-reveal'>
                            <label>Access Architecture</label>
                            <h2>Roles</h2>
                            <p>Manage role hierarchy, menu nodes, and access mappings inside the control layer.</p>
                        </div>
                        <label>Content</label>
                        <div className='roles-box add-role-box'>
                            <label>Roles</label>
                            <input className='input' type='text' placeholder='Enter role name' value={roleName} onChange={(e)=>setRoleName(e.target.value)} />
                            <div className='action-buttons'>
                                <button className='btn-primary' onClick={()=>addRole()}>Add Role</button>
                                <button className='btn-danger danger-button' onClick={()=>removeRole()}>Remove Role</button>
                            </div>
                        </div>
                        <label>Menu</label>
                        <div className='roles-box add-menu-box'>
                            <label>Menu</label>
                            <input className='input' type='text' placeholder='Enter menu name' value={menuName} onChange={(e)=>setMenuName(e.target.value)} />
                            <div className='action-buttons'>
                                <button className='btn-primary' onClick={()=>addMenu()}>Add Menu</button>
                                <button className='btn-danger danger-button' onClick={()=>removeMenu()}>Remove Menu</button>
                            </div>
                        </div>
                        <label>Progress</label>
                        <div className='roles-box progress-box'>
                            <label>Progress Bar</label>
                            <div className='progress-actions'>
                                <button className={progressMode === "spinner" ? "btn-primary active-progress" : "btn-outline"} onClick={()=>previewProgress("spinner")}>Spinner</button>
                                <button className={progressMode === "line-mode" ? "btn-primary active-progress" : "btn-outline"} onClick={()=>previewProgress("line-mode")}>Line</button>
                                <button className={progressMode === "dots-mode" ? "btn-primary active-progress" : "btn-outline"} onClick={()=>previewProgress("dots-mode")}>Dots</button>
                            </div>
                        </div>
                        <label>Menu</label>
                        <div className='roles-box map-box'>
                            <div className='map-left'>
                                <label>Map Menu with Roles</label>
                                <select className='input' value={selectedRole} onChange={(e)=>setSelectedRole(e.target.value)}>
                                    <option value=''>Select Role</option>
                                    {roleOptions.map((role)=>(
                                        <option key={role.role} value={role.role}>{role.rolename}</option>
                                    ))}
                                </select>
                            </div>
                            <div className='map-right'>
                                {menuOptions.map((menu)=>(
                                    <label key={menu.mid}><input type='checkbox' checked={selectedMenus.includes(menu.mid)} onChange={()=>handleMenuSelection(menu.mid)} /> <span>{menu.menu}</span></label>
                                ))}
                                <button className='btn-primary' onClick={()=>mapRoleMenus()}>Add</button>
                            </div>
                        </div>
                    </div>
                );
            case "Report":
                return (
                    <div className='report-content'>
                        <div className='report-panel'>
                            <h2>Report</h2>
                            <p>No reports available</p>
                            <label>This section is under construction</label>
                        </div>
                    </div>
                );
            default:
                return <div className='page-section'><h2>{activeMenu}</h2></div>;
        }
    }

    const navMenus = [
        ...sideMenus.map((menu)=>({ key: getMenuScreen(menu.menu), label: menu.menu })),
        ...(!sideMenus.some((menu)=>getMenuScreen(menu.menu) === "Roles") ? [{ key: "Roles", label: "Roles" }] : []),
        { key: "Report", label: "Report" }
    ].filter((menu, index, arr)=>arr.findIndex((item)=>item.key === menu.key) === index);

    return (
        <div ref={homeRef} className='home'>
            <CustomHomeCursor />
            <TopTransitionBar activeMenu={activeMenu} />
            <header className={isScrolled ? 'home-header scrolled' : 'home-header'}>
                <button className='home-logo' onClick={()=>navigateMenu("Dashboard")}>Micro-Task Hub</button>
                <span className='home-separator' aria-hidden='true'></span>
                <nav className='home-nav' aria-label='Authenticated navigation'>
                    {navMenus.map((menu)=>(
                        <button key={menu.key} className={activeMenu === menu.key ? 'nav-link active' : 'nav-link'} onClick={()=>navigateMenu(menu.key)}>{menu.label}</button>
                    ))}
                </nav>
                <div className='home-user'>
                    <span>{fullname || "User"}</span>
                    <button className='logout-button' aria-label='Logout' onClick={()=>logout()}>⏻</button>
                    <button className='menu-button' onClick={()=>setIsMenuOpen(true)}>Menu</button>
                </div>
            </header>
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div className='mobile-menu-overlay' initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                        <button className='overlay-close' onClick={()=>setIsMenuOpen(false)}>×</button>
                        <div className='overlay-links'>
                            {navMenus.map((menu, index)=>(
                                <motion.button key={menu.key} initial={{ opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }} onClick={()=>navigateMenu(menu.key)}>{menu.label}</motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <main className='home-content'>
                <AnimatePresence mode='wait'>
                    <motion.section key={activeMenu} className={`page-frame page-${activeMenu.toLowerCase().replaceAll(" ", "-")}`} variants={pageVariants} initial='initial' animate='animate' exit='exit'>
                        {renderContent()}
                    </motion.section>
                </AnimatePresence>
            </main>
            <ProgressBar isProgress={isProgress} mode={progressMode}/>
        </div>
    );
}

export default Home;
