import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    PolarAngleAxis,
    RadialBar,
    RadialBarChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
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

function normalizeMenuIds(menuIds){
    if(!Array.isArray(menuIds))
        return [];

    return menuIds
        .map((menuId)=>Number(menuId))
        .filter((menuId)=>Number.isFinite(menuId));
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
    return <Motion.div key={activeMenu} className="home-transition-bar" initial={{ width: "0%", opacity: 1 }} animate={{ width: ["0%", "60%", "85%", "100%"], opacity: [1, 1, 1, 0] }} transition={{ duration: 0.85, times: [0, 0.12, 0.72, 1], ease: "easeOut" }} />;
}

function WelcomeTransition({ onComplete }){
    useEffect(()=>{
        const timer = window.setTimeout(()=>onComplete?.(), 3400);
        return ()=>window.clearTimeout(timer);
    }, [onComplete]);

    const beams = Array.from({ length: 8 }, (_, index)=>index);

    return (
        <Motion.div
            className='welcome-transition'
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04, filter: "blur(16px)" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
            <div className='welcome-void' aria-hidden='true'>
                <span className='welcome-core'></span>
                <span className='welcome-ring ring-one'></span>
                <span className='welcome-ring ring-two'></span>
                <span className='welcome-grid'></span>
                {beams.map((beam)=>(
                    <span key={beam} className='welcome-beam' style={{ "--beam-angle": `${beam * 22.5}deg`, "--beam-delay": `${beam * 0.08}s` }}></span>
                ))}
            </div>
            <Motion.div
                className='welcome-message'
                initial={{ opacity: 0, y: 34, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1.05, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
                <span>Experience Initiated</span>
                <h1>Welcome to the unique UI/UX created by Mr.Kartikeya in guidance of Mr.Elangovan Sir</h1>
                <p>Opening the control universe...</p>
            </Motion.div>
        </Motion.div>
    );
}

function LogoutTransition({ isLeaving, onCancel, onConfirm }){
    const orbitNodes = Array.from({ length: 5 }, (_, index)=>index);

    return (
        <Motion.div
            className='logout-transition'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
            <div className='logout-scene' aria-hidden='true'>
                <span className='logout-eclipse'></span>
                <span className='logout-horizon'></span>
                <span className='logout-rift'></span>
                {orbitNodes.map((node)=>(
                    <span key={node} className='logout-node' style={{ "--node-angle": `${node * 72}deg`, "--node-delay": `${node * 0.16}s` }}></span>
                ))}
            </div>
            <Motion.div
                className={isLeaving ? 'logout-dialog leaving' : 'logout-dialog'}
                initial={{ opacity: 0, y: 42, rotateX: 12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, y: -34, rotateX: -10, scale: 0.96 }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            >
                <span className='logout-kicker'>{isLeaving ? "Closing Portal" : "Exit Portal"}</span>
                <h2>Are you really sure you wanna quit, is someone waiting for you 🌚🌚</h2>
                <p>{isLeaving ? "Session memories are dissolving into light." : "The dashboard can hold the door open a little longer."}</p>
                <div className='logout-actions'>
                    <button className='logout-cancel' type='button' onClick={onCancel} disabled={isLeaving}>Stay</button>
                    <button className='logout-confirm' type='button' onClick={onConfirm} disabled={isLeaving}>{isLeaving ? "Quitting..." : "Quit"}</button>
                </div>
            </Motion.div>
        </Motion.div>
    );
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

function ChartTooltip({ active, payload, label }){
    if(!active || !payload?.length)
        return null;

    return (
        <div className='chart-tooltip'>
            <span>{label || payload[0].name}</span>
            <strong>{payload[0].value}</strong>
        </div>
    );
}

function MetricRing({ label, value, color = "#d8c39a" }){
    const normalizedValue = Math.max(0, Math.min(100, Number(value) || 0));

    return (
        <div className='metric-ring'>
            <ResponsiveContainer width='100%' height={118}>
                <RadialBarChart innerRadius='72%' outerRadius='92%' data={[{ name: label, value: normalizedValue }]} startAngle={90} endAngle={-270}>
                    <PolarAngleAxis type='number' domain={[0, 100]} tick={false} />
                    <RadialBar dataKey='value' cornerRadius={12} fill={color} background={{ fill: "rgba(255,255,255,.08)" }} />
                </RadialBarChart>
            </ResponsiveContainer>
            <div className='metric-ring-center'>
                <strong><CountUpNumber value={normalizedValue} />%</strong>
                <span>{label}</span>
            </div>
        </div>
    );
}

function parseDate(value){
    if(!value)
        return null;

    const parsed = new Date(value);
    if(Number.isNaN(parsed.getTime()))
        return null;
    return parsed;
}

function getSavedSignupProfile(){
    try{
        return JSON.parse(localStorage.getItem("signupProfile") || "{}");
    }catch{
        return {};
    }
}

function normalizeTaskList(taskList){
    if(!Array.isArray(taskList))
        return [];

    return taskList.map((task)=>({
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
    }));
}

const Home = () => {
    const homeRef = useRef(null);
    const logoutTimerRef = useRef(null);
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
    const [roleMenuMap, setRoleMenuMap] = useState({});
    const [mappingStatus, setMappingStatus] = useState("");
    const [progressMode, setProgressMode] = useState("spinner");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [liveTick, setLiveTick] = useState(0);
    const [currentRole, setCurrentRole] = useState("");
    const [sideMenus, setSideMenus] = useState(defaultSideMenus);
    const [roleOptions, setRoleOptions] = useState(defaultRoles);
    const [menuOptions, setMenuOptions] = useState(defaultMenus);
    const [isWelcomeVisible, setIsWelcomeVisible] = useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [isLogoutPromptOpen, setIsLogoutPromptOpen] = useState(false);
    const [isLogoutClosing, setIsLogoutClosing] = useState(false);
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
    const [registrationData, setRegistrationData] = useState({
        fullname: "",
        phone: "",
        email: "",
        role: "1",
        password: "",
        retypepassword: ""
    });
    const [registrationErrors, setRegistrationErrors] = useState({});
    const closeWelcomeTransition = useCallback(()=>setIsWelcomeVisible(false), []);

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
            status: Number(user.status || 0),
            createdOn: user.createdOn || user.createdAt || user.registeredOn || user.dateCreated || ""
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
        setTasks(normalizeTaskList(taskList));
    }, []);

    const loadDashboardTasks = useCallback((res)=>{
        if(res.code && res.code !== 200)
            return;

        const taskList = Array.isArray(res) ? res : res.tasks || res.data || [];
        setTasks(normalizeTaskList(taskList));
    }, []);

    const loadRoleMapping = useCallback((res)=>{
        setMappingStatus("");
        if(res.code && res.code !== 200){
            setSelectedMenus([]);
            setMappingStatus(res.message || "Unable to load mapped menus for this role.");
            return;
        }

        const menuIds = normalizeMenuIds(res.menuIds || res.menus || res.data || []);
        const role = String(res.role || selectedRole);
        setRoleMenuMap((prev)=>({...prev, [role]: menuIds}));
        setSelectedMenus(menuIds);
        setMappingStatus(menuIds.length > 0 ? `${menuIds.length} mapped menu${menuIds.length === 1 ? "" : "s"} loaded from database.` : "No menus are mapped to this role yet.");
    }, [selectedRole]);

    useEffect(()=>{
        const token = localStorage.getItem("token");
        if(!token)
            performLogout();
        else{
            Promise.resolve().then(() => {
                const payload = getJwtPayload(token);
                setCurrentRole(String(payload.role || ""));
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
                callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, token);
                callApi("GET", apibaseurl + "/taskservice/listtask", null, null, loadDashboardTasks, token);
            });
        }
    }, [loadDashboardTasks, loadMenus, loadRoles, loadUinfo, loadUsers]);

    useEffect(()=>{
        return ()=>window.clearTimeout(logoutTimerRef.current);
    }, []);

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

    useEffect(()=>{
        if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return undefined;

        const timer = window.setInterval(()=>setLiveTick((tick)=>tick + 1), 2600);
        return ()=>window.clearInterval(timer);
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
            gsap.to(".cinema-bg", {
                backgroundPosition: "120px 180px, 160px 140px",
                ease: "none",
                scrollTrigger: {
                    trigger: ".dashboard-cinema-hero",
                    start: "top top",
                    end: "bottom top",
                    scrub: 1
                }
            });
        }, homeRef);
        return ()=>ctx.revert();
    }, { dependencies: [activeMenu, tasks.length, users.length, roleOptions.length, menuOptions.length], scope: homeRef });

    function getToken(){
        return localStorage.getItem("token") || "";
    }

    function refreshSessionMenus(){
        callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, getToken());
    }

    function refreshOperationalData(){
        const token = getToken();
        callApi("GET", apibaseurl + "/roles", null, null, loadRoles, token);
        callApi("GET", apibaseurl + "/menus", null, null, loadMenus, token);
        callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, token);
        callApi("GET", apibaseurl + "/taskservice/listtask", null, null, loadDashboardTasks, token);
    }

    function performLogout(){
        localStorage.clear();
        window.location.replace("/");
    }

    function requestLogout(){
        setIsMenuOpen(false);
        setIsLogoutPromptOpen(true);
    }

    function cancelLogout(){
        if(isLogoutClosing)
            return;

        setIsLogoutPromptOpen(false);
    }

    function confirmLogout(){
        if(isLogoutClosing)
            return;

        setIsLogoutClosing(true);
        logoutTimerRef.current = window.setTimeout(()=>performLogout(), 1150);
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
                selectRoleForMapping(String(newRole.role));
            }
            alert(res.message || "Role added successfully");
            setRoleName("");
            refreshOperationalData();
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
            setRoleMenuMap((prev)=>{
                const next = {...prev};
                delete next[String(removedRole)];
                return next;
            });
            setSelectedRole("");
            setRoleName("");
            refreshOperationalData();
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
            }
            setMenuName("");
            refreshOperationalData();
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
            setRoleMenuMap((prev)=>Object.fromEntries(Object.entries(prev).map(([role, menuIds])=>[
                role,
                menuIds.filter((mid)=>!removedMenuIds.includes(Number(mid)))
            ])));
            setSelectedMenus([]);
            setMenuName("");
            refreshOperationalData();
        }
    }

    function handleMenuSelection(mid){
        setSelectedMenus((prev)=> prev.includes(mid) ? prev.filter((m)=>m !== mid) : [...prev, mid]);
    }

    function selectRoleForMapping(role){
        setSelectedRole(role);
        if(role === ""){
            setSelectedMenus([]);
            setMappingStatus("Select a role to load its existing database mappings.");
            return;
        }

        const cachedMenus = roleMenuMap[String(role)];
        if(cachedMenus){
            setSelectedMenus(cachedMenus);
            setMappingStatus(cachedMenus.length > 0 ? `${cachedMenus.length} mapped menu${cachedMenus.length === 1 ? "" : "s"} loaded from database.` : "No menus are mapped to this role yet.");
            return;
        }

        setSelectedMenus([]);
        setMappingStatus("Loading mapped menus from database...");
        callApi("GET", apibaseurl + `/role-mappings/${role}`, null, null, loadRoleMapping, getToken());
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
            const mappedRole = String(selectedRole);
            const mappedMenus = selectedMenus.map(Number);
            setRoleMenuMap((prev)=>({...prev, [mappedRole]: mappedMenus}));
            setMappingStatus(`${mappedMenus.length} mapped menu${mappedMenus.length === 1 ? "" : "s"} saved to database.`);
            if(Number(mappedRole) === Number(currentRole))
                refreshSessionMenus();
            refreshOperationalData();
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

    function handleRegistrationInput(e){
        const {name, value} = e.target;
        setRegistrationData({...registrationData, [name]: value});
    }

    function validateRegistration(){
        const errors = {};
        if(registrationData.fullname.trim() === "") errors.fullname = true;
        if(registrationData.phone.trim() === "") errors.phone = true;
        if(registrationData.email.trim() === "") errors.email = true;
        if(registrationData.role === "") errors.role = true;
        if(registrationData.password.trim() === "") errors.password = true;
        if(registrationData.retypepassword.trim() === "" || registrationData.password !== registrationData.retypepassword) errors.retypepassword = true;
        setRegistrationErrors(errors);
        return Object.keys(errors).length > 0;
    }

    function registerUser(){
        if(validateRegistration())
            return;

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/signup", registrationData, null, registerUserResponse);
    }

    function registerUserResponse(res){
        setIsProgress(false);
        alert(res.message || "User registered successfully");
        if(res.code === 200){
            setRegistrationData({
                fullname: "",
                phone: "",
                email: "",
                role: "1",
                password: "",
                retypepassword: ""
            });
            setRegistrationErrors({});
            setIsProgress(true);
            callApi("GET", apibaseurl + "/authservice/users", null, null, loadUsers, getToken());
            refreshOperationalData();
        }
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
            case "Dashboard": {
                const completedTasks = tasks.filter((task)=>String(task.status).toLowerCase() === "completed").length;
                const pendingTasks = tasks.filter((task)=>String(task.status).toLowerCase() !== "completed").length;
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const delayedTasks = tasks.filter((task)=>{
                    const dueDate = parseDate(task.dueDate);
                    return dueDate && dueDate < today && String(task.status).toLowerCase() !== "completed";
                }).length;
                const adminRoles = roleOptions.filter((role)=>normalizeRoleName(role.rolename).includes("admin")).length;
                const managerRoles = roleOptions.filter((role)=>normalizeRoleName(role.rolename).includes("manager")).length;
                const employeeRoles = Math.max(roleOptions.length - adminRoles - managerRoles, 0);
                const defaultRoleNames = defaultRoles.map((role)=>normalizeRoleName(role.rolename));
                const newlyCreatedRoles = roleOptions.filter((role)=>!defaultRoleNames.includes(normalizeRoleName(role.rolename))).length;
                const activeUsers = users.filter((user)=>Number(user.status) === 1).length;
                const onlineUsers = Math.max(Math.min(activeUsers, users.length), 0);
                const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
                const newRegistrations = users.filter((user)=>{
                    const createdOn = parseDate(user.createdOn);
                    return createdOn && createdOn.getTime() >= sevenDaysAgo;
                }).length;
                const taskCompletion = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
                const pendingRatio = tasks.length ? Math.round((pendingTasks / tasks.length) * 100) : 0;
                const delayedRatio = tasks.length ? Math.round((delayedTasks / tasks.length) * 100) : 0;
                const activeUserRatio = users.length ? Math.round((activeUsers / users.length) * 100) : 0;
                const wave = (index, strength = 2)=>Math.round(Math.sin((liveTick + index) * 0.85) * strength);
                const taskTrendData = Array.from({ length: 7 }, (_, index)=>({
                    name: `T${index + 1}`,
                    completed: Math.max(0, completedTasks + wave(index, 2)),
                    pending: Math.max(0, pendingTasks + wave(index + 2, 2))
                }));
                const userActivityData = Array.from({ length: 8 }, (_, index)=>({
                    name: `N${index + 1}`,
                    active: Math.max(0, activeUsers + wave(index, 2)),
                    online: Math.max(0, onlineUsers + wave(index + 1, 1))
                }));
                const roleDistribution = [
                    { name: "Admin", value: adminRoles },
                    { name: "Manager", value: managerRoles },
                    { name: "Employee", value: employeeRoles },
                    { name: "New", value: newlyCreatedRoles }
                ].filter((item)=>item.value > 0);
                const roleChartData = roleDistribution.length ? roleDistribution : [{ name: "Roles", value: roleOptions.length || 1 }];
                const overviewChartData = [
                    { name: "Tasks", value: tasks.length },
                    { name: "Roles", value: roleOptions.length },
                    { name: "Users", value: users.length },
                    { name: "Menus", value: menuOptions.length }
                ];
                const heatmapData = Array.from({ length: 28 }, (_, index)=>Math.max(8, Math.min(100, 38 + tasks.length * 3 + users.length * 2 + wave(index, 24))));
                const pillarData = [
                    {
                        key: "tasks",
                        title: "Tasks",
                        kicker: "Operational load",
                        value: tasks.length,
                        stats: [
                            ["Total Tasks", tasks.length],
                            ["Pending Tasks", pendingTasks],
                            ["Completed Tasks", completedTasks],
                            ["Delayed Tasks", delayedTasks]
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
                            ["Employee Roles", employeeRoles],
                            ["Newly Created", newlyCreatedRoles]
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
                            ["Online Users", onlineUsers],
                            ["New Registrations", newRegistrations]
                        ]
                    }
                ];
                const analytics = [
                    ["Task Completion", taskCompletion, "%"],
                    ["Pending Load", pendingRatio, "%"],
                    ["Active Users", activeUserRatio, "%"],
                    ["Access Nodes", menuOptions.length, ""]
                ];
                return (
                    <div className='dashboard-panel'>
                        <section className='dashboard-cinema-hero'>
                            <div className='cinema-bg' aria-hidden='true'>
                                <span className='ambient-orb orb-one'></span>
                                <span className='ambient-orb orb-two'></span>
                                <span className='light-streak streak-one'></span>
                                <span className='light-streak streak-two'></span>
                                <span className='particle-field'></span>
                            </div>
                            <Motion.div className='cinema-intro' initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
                                <label>Micro Task Hub / AI operations layer</label>
                                <h2>Enterprise Control Center</h2>
                                <div className='system-pulse'><span></span>Live Sync</div>
                            </Motion.div>
                            <div className='pillar-stage'>
                                {pillarData.map((pillar, index)=>(
                                    <Motion.div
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
                                        {pillar.key === "tasks" && (
                                            <div className='pillar-chart pillar-rings'>
                                                <MetricRing label='Complete' value={taskCompletion} color='#d8c39a' />
                                                <MetricRing label='Delayed' value={delayedRatio} color='#74e8e2' />
                                            </div>
                                        )}
                                        {pillar.key === "roles" && (
                                            <div className='pillar-chart role-distribution-chart'>
                                                <ResponsiveContainer width='100%' height={122}>
                                                    <PieChart>
                                                        <Pie data={roleChartData} dataKey='value' nameKey='name' innerRadius={34} outerRadius={52} paddingAngle={4}>
                                                            {roleChartData.map((entry, roleIndex)=>(
                                                                <Cell key={entry.name} fill={["#d8c39a", "#74e8e2", "#f4efe5", "#8f7d5c"][roleIndex % 4]} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip content={<ChartTooltip />} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        )}
                                        {pillar.key === "users" && (
                                            <div className='pillar-chart user-activity-chart'>
                                                <ResponsiveContainer width='100%' height={124}>
                                                    <AreaChart data={userActivityData}>
                                                        <defs>
                                                            <linearGradient id='userGlow' x1='0' y1='0' x2='0' y2='1'>
                                                                <stop offset='0%' stopColor='#74e8e2' stopOpacity={0.72} />
                                                                <stop offset='100%' stopColor='#74e8e2' stopOpacity={0.02} />
                                                            </linearGradient>
                                                        </defs>
                                                        <Area type='monotone' dataKey='active' stroke='#74e8e2' fill='url(#userGlow)' strokeWidth={2} dot={false} isAnimationActive />
                                                        <Tooltip content={<ChartTooltip />} />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        )}
                                        <div className='pillar-lines'>
                                            {pillar.stats.map(([label, value])=>(
                                                <p key={label}><span>{label}</span><b><CountUpNumber value={value} /></b></p>
                                            ))}
                                        </div>
                                    </Motion.div>
                                ))}
                            </div>
                            <div className='scroll-cue'>Scroll to analyze</div>
                        </section>
                        <section className='analytics-section cinematic-reveal'>
                            <div className='section-heading'>
                                <label>Operational Analytics</label>
                                <h3>Living Signal Layer</h3>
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
                        <section className='dashboard-charts cinematic-reveal'>
                            <div className='widget-card chart-card'>
                                <div className='widget-header'>
                                    <label>Command Load</label>
                                    <span>Animated bars</span>
                                </div>
                                <ResponsiveContainer width='100%' height={260}>
                                    <BarChart data={overviewChartData}>
                                        <XAxis dataKey='name' axisLine={false} tickLine={false} tick={{ fill: "rgba(232,214,177,.58)", fontSize: 11 }} />
                                        <YAxis hide />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Bar dataKey='value' radius={[8, 8, 0, 0]} fill='#d8c39a' isAnimationActive />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className='widget-card chart-card'>
                                <div className='widget-header'>
                                    <label>Task Trajectory</label>
                                    <span>Live line</span>
                                </div>
                                <ResponsiveContainer width='100%' height={260}>
                                    <LineChart data={taskTrendData}>
                                        <XAxis dataKey='name' axisLine={false} tickLine={false} tick={{ fill: "rgba(232,214,177,.58)", fontSize: 11 }} />
                                        <YAxis hide />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Line type='monotone' dataKey='completed' stroke='#d8c39a' strokeWidth={3} dot={{ r: 3, fill: "#d8c39a" }} isAnimationActive />
                                        <Line type='monotone' dataKey='pending' stroke='#74e8e2' strokeWidth={2} dot={false} isAnimationActive />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className='widget-card chart-card'>
                                <div className='widget-header'>
                                    <label>Role Distribution</label>
                                    <span>Donut depth</span>
                                </div>
                                <ResponsiveContainer width='100%' height={260}>
                                    <PieChart>
                                        <Pie data={roleChartData} dataKey='value' nameKey='name' innerRadius={62} outerRadius={92} paddingAngle={5}>
                                            {roleChartData.map((entry, roleIndex)=>(
                                                <Cell key={entry.name} fill={["#d8c39a", "#74e8e2", "#f4efe5", "#8f7d5c"][roleIndex % 4]} />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<ChartTooltip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                        <section className='intelligence-grid cinematic-reveal'>
                            <div className='widget-card heatmap-card'>
                                <div className='widget-header'>
                                    <label>Authorization Heatmap</label>
                                    <span>Role/menu pulse</span>
                                </div>
                                <div className='heatmap-grid'>
                                    {heatmapData.map((value, index)=>(
                                        <i key={index} style={{ "--heat": value, animationDelay: `${index * 45}ms` }}></i>
                                    ))}
                                </div>
                            </div>
                            <div className='widget-card timeline-card'>
                                <div className='widget-header'>
                                    <label>Enterprise Timeline</label>
                                    <span>Workflow trace</span>
                                </div>
                                <div className='ops-timeline'>
                                    <p><b>01</b><span>Authentication token validated</span></p>
                                    <p><b>02</b><span>Role database synchronized</span></p>
                                    <p><b>03</b><span>Menu permissions resolved dynamically</span></p>
                                    <p><b>04</b><span>Task operations ready</span></p>
                                </div>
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
                        <div className='home-marquee cinematic-reveal'><div>LIVE SYNC / ROLE DATABASE LINKED / MENU MAPPING ONLINE / JWT CHANNEL ACTIVE / ACCESS FLOW NOMINAL / LIVE SYNC / ROLE DATABASE LINKED / MENU MAPPING ONLINE / JWT CHANNEL ACTIVE / ACCESS FLOW NOMINAL /</div></div>
                    </div>
                );
            }
            case "My Task":
                return (
                    <div className='task-manager-content'>
                        <div className='module-hero cinematic-reveal'>
                            <label>Assigned work</label>
                            <h2>My Task</h2>
                            <p>Review work assigned by you or to you with live status, priority, and due-date context.</p>
                        </div>
                        <div className='task-table-wrap cinematic-reveal'>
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
                        <div className='module-hero cinematic-reveal'>
                            <label>Workspace</label>
                            <h2>Task Manager</h2>
                            <p>Create operational tasks, assign ownership, set priority, and preserve the existing backend task flow.</p>
                        </div>
                        <div className='task-entry-panel cinematic-reveal'>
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
                        <div className='task-table-wrap cinematic-reveal'>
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
                        <div className='module-hero cinematic-reveal'>
                            <label>Administration</label>
                            <h2>User Manager</h2>
                            <p>Register users against live role data and inspect account status from the same control plane.</p>
                        </div>
                        <div className='user-registration-panel cinematic-reveal'>
                            <div className='form-panel-heading'>
                                <label>User Registration</label>
                                <span>Uses the existing signup API and dynamic role list.</span>
                            </div>
                            <div className='user-registration-grid'>
                                <input className={registrationErrors.fullname ? 'input input-error' : 'input'} type='text' name='fullname' placeholder='Full name' value={registrationData.fullname} onChange={(e)=>handleRegistrationInput(e)} />
                                <input className={registrationErrors.phone ? 'input input-error' : 'input'} type='text' name='phone' placeholder='Mobile number' value={registrationData.phone} onChange={(e)=>handleRegistrationInput(e)} />
                                <input className={registrationErrors.email ? 'input input-error' : 'input'} type='text' name='email' placeholder='Email address' value={registrationData.email} onChange={(e)=>handleRegistrationInput(e)} />
                                <select className={registrationErrors.role ? 'input input-error' : 'input'} name='role' value={registrationData.role} onChange={(e)=>handleRegistrationInput(e)}>
                                    <option value=''>Select Role</option>
                                    {roleOptions.map((role)=>(
                                        <option key={role.role} value={role.role}>{role.rolename}</option>
                                    ))}
                                </select>
                                <input className={registrationErrors.password ? 'input input-error' : 'input'} type='password' name='password' placeholder='Password' value={registrationData.password} onChange={(e)=>handleRegistrationInput(e)} />
                                <input className={registrationErrors.retypepassword ? 'input input-error' : 'input'} type='password' name='retypepassword' placeholder='Re-type password' value={registrationData.retypepassword} onChange={(e)=>handleRegistrationInput(e)} />
                                <button className='btn-primary' onClick={()=>registerUser()}>Register User</button>
                            </div>
                        </div>
                        <div className='users-header cinematic-reveal'>
                            <div>
                                <label>Database View</label>
                                <h2>Users</h2>
                            </div>
                            <button className='btn-primary' onClick={()=>loadUserManager()}>Refresh</button>
                        </div>
                        {usersMessage && <div className='empty-state'>{usersMessage}</div>}
                        <div className='users-table-wrap cinematic-reveal'>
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
                                <select className='input' value={selectedRole} onChange={(e)=>selectRoleForMapping(e.target.value)}>
                                    <option value=''>Select Role</option>
                                    {roleOptions.map((role)=>(
                                        <option key={role.role} value={role.role}>{role.rolename}</option>
                                    ))}
                                </select>
                                <p className='mapping-status'>{selectedRole ? mappingStatus : "Select a role to load its existing database mappings."}</p>
                            </div>
                            <div className='map-right'>
                                {menuOptions.map((menu)=>(
                                    <label key={menu.mid} className={selectedMenus.includes(Number(menu.mid)) ? "mapped-menu active" : "mapped-menu"}>
                                        <input type='checkbox' checked={selectedMenus.includes(Number(menu.mid))} onChange={()=>handleMenuSelection(Number(menu.mid))} />
                                        <span>{menu.menu}</span>
                                    </label>
                                ))}
                                <button className='btn-primary' onClick={()=>mapRoleMenus()}>Add</button>
                            </div>
                        </div>
                    </div>
                );
            case "Report":
                return (
                    <div className='report-content'>
                        <div className='report-panel report-building-panel'>
                            <div className='report-orbit' aria-hidden='true'>
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                            <label>Report Intelligence</label>
                            <h2>Report</h2>
                            <p>Analytics module is getting developed</p>
                            <div className='report-build-track'>
                                <i></i>
                            </div>
                            <div className='report-build-steps'>
                                <span>Schema sync</span>
                                <span>Task insights</span>
                                <span>Role analytics</span>
                            </div>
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
            <AnimatePresence>
                {isWelcomeVisible && <WelcomeTransition onComplete={closeWelcomeTransition} />}
            </AnimatePresence>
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
                    <button className='logout-button' aria-label='Logout' onClick={()=>requestLogout()}><span className='logout-icon'></span></button>
                    <button className='menu-button' onClick={()=>setIsMenuOpen(true)}>Menu</button>
                </div>
            </header>
            <AnimatePresence>
                {isMenuOpen && (
                    <Motion.div className='mobile-menu-overlay' initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                        <button className='overlay-close' onClick={()=>setIsMenuOpen(false)}>X</button>
                        <div className='overlay-links'>
                            {navMenus.map((menu, index)=>(
                                <Motion.button key={menu.key} initial={{ opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }} onClick={()=>navigateMenu(menu.key)}>{menu.label}</Motion.button>
                            ))}
                        </div>
                    </Motion.div>
                )}
            </AnimatePresence>
            <AnimatePresence>
                {isLogoutPromptOpen && <LogoutTransition isLeaving={isLogoutClosing} onCancel={cancelLogout} onConfirm={confirmLogout} />}
            </AnimatePresence>
            <div className='home-shell'>
                <aside className='home-rail' aria-label='Role based menu'>
                    <div className='rail-status'>
                        <span></span>
                        <b>RBAC</b>
                    </div>
                    <div className='rail-menu'>
                        {navMenus.map((menu, index)=>(
                            <button key={menu.key} className={activeMenu === menu.key ? 'rail-link active' : 'rail-link'} onClick={()=>navigateMenu(menu.key)}>
                                <i>{String(index + 1).padStart(2, "0")}</i>
                                <span>{menu.label}</span>
                            </button>
                        ))}
                    </div>
                </aside>
                <main className='home-content'>
                    <AnimatePresence mode='wait'>
                        <Motion.section key={activeMenu} className={`page-frame page-${activeMenu.toLowerCase().replaceAll(" ", "-")}`} variants={pageVariants} initial='initial' animate='animate' exit='exit'>
                            {renderContent()}
                        </Motion.section>
                    </AnimatePresence>
                </main>
            </div>
            <ProgressBar isProgress={isProgress} mode={progressMode}/>
        </div>
    );
}

export default Home;
