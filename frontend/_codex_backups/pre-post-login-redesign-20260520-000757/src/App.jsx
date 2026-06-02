import { useCallback, useEffect, useRef, useState } from 'react';
import { imgurl, callApi, apibaseurl, defaultRoles, mergeRoles, normalizeRoles } from './lib';
import './App.css';
import ProgressBar from './components/ProgressBar.jsx';
import { useState as useReactState } from 'react';
import BootScreen from './components/BootScreen.jsx';
import Cursor from './components/Cursor.jsx';
import Navbar from './components/Navbar.jsx';
import LandingHero from './components/LandingHero.jsx';
import Features from './components/Features.jsx';
import Stats from './components/Stats.jsx';
import HowItWorks from './components/HowItWorks.jsx';
import ParticleFooter from './components/ParticleFooter.jsx';

const App = () => {
    const [booting, setBooting] = useReactState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [isSignin, setIsSignIn] = useState(true);
    const finput = useRef();
    const [isProgress, setIsProgress] = useState(false);
    const [errorData, setErrorData] = useState({});
    const [roleOptions, setRoleOptions] = useState(defaultRoles);
    const [signinPanel, setSigninPanel] = useState("password");

    const [signupData, setSignupData] = useState({
        fullname: "",
        phone: "",
        email: "",
        role: "1",
        password: "",
        retypepassword: ""
    });

    const [signinData, setSigninData] = useState({
        username: "",
        password: ""
    });
    const [forgotData, setForgotData] = useState({
        email: ""
    });
    const [alternateData, setAlternateData] = useState({
        email: "",
        accessCode: ""
    });

    const loadRoles = useCallback((res)=>{
        const roles = normalizeRoles(Array.isArray(res) ? res : res.roles || res.rolelist || res.data);
        if(roles.length > 0){
            setRoleOptions((prev)=>mergeRoles(prev, roles));
            setSignupData((prev)=> prev.role ? prev : {...prev, role: String(roles[0].role)});
        }
    }, []);

    useEffect(()=>{
        setTimeout(() => {finput.current?.focus();}, 0);
    }, [isSignin, signinPanel]);

    useEffect(()=>{
        callApi("GET", apibaseurl + "/roles", null, null, loadRoles);
    }, [loadRoles]);

    function switchWindow(){
        setIsSignIn(prev => !prev);
        setSigninPanel("password");
        setErrorData({});
        setSigninData({
            username: "",
            password: ""
        });
        setForgotData({
            email: ""
        });
        setAlternateData({
            email: "",
            accessCode: ""
        });

        setSignupData({
            fullname: "",
            phone: "",
            email: "",
            role: "1",
            password: "",
            retypepassword: ""
        });
    }

    function handleSigninInput(e){
        const {name, value} = e.target;
        setSigninData({...signinData, [name]: value});
    }

    function handleSignupInput(e){
        const {name, value} = e.target;
        setSignupData({...signupData, [name]: value});
    }

    function handleForgotInput(e){
        const {name, value} = e.target;
        setForgotData({...forgotData, [name]: value});
    }

    function handleAlternateInput(e){
        const {name, value} = e.target;
        setAlternateData({...alternateData, [name]: value});
    }

    function validateSignup(){
        let errors = {};
        if(signupData.fullname === "") errors.fullname = true;
        if(signupData.phone === "") errors.phone = true;
        if(signupData.email === "") errors.email = true;
        if(signupData.role === "") errors.role = true;
        if(signupData.password === "") errors.password = true;
        if(signupData.retypepassword === "" || signupData.password !== signupData.retypepassword) errors.retypepassword = true;
        setErrorData(errors);
        return Object.keys(errors).length > 0;
    }

    function validateSignin(){
        let errors = {};
        if(signinData.username === "") errors.username = true;
        if(signinData.password === "") errors.password = true;
        setErrorData(errors);
        return Object.keys(errors).length > 0;
    }

    function signin(){
        /*Connect backend using callApi() function from lib.js
        Refer lib.js for callApi() parameters*/
        if(validateSignin())
            return;

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/signin", signinData, null, signinResponseHandler);
    }

    function sendPasswordReset(){
        if(forgotData.email.trim() === ""){
            setErrorData({forgotEmail: true});
            return;
        }

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/forgot-password", {email: forgotData.email.trim()}, null, forgotPasswordResponseHandler);
    }

    function alternateSignin(){
        let errors = {};
        if(alternateData.email.trim() === "") errors.alternateEmail = true;
        if(alternateData.accessCode.trim() === "") errors.accessCode = true;
        setErrorData(errors);
        if(Object.keys(errors).length > 0)
            return;

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/signin-alternate", {
            email: alternateData.email.trim(),
            accessCode: alternateData.accessCode.trim()
        }, null, alternateSigninResponseHandler);
    }

    function signup(){
        /*Connect backend using callApi() function from lib.js
        Refer lib.js for callApi() parameters*/
        if(validateSignup())
            return;

        setIsProgress(true);
        callApi("POST", apibaseurl + "/authservice/signup", signupData, null, signupResponseHandler);
    }

    function signinResponseHandler(res){
        if(res.code != 200)
            alert(res.message);
        else{
            localStorage.setItem("token", res.jwt);
            localStorage.setItem("loginEmail", signinData.username.trim());
            window.location.replace("/home");
        }  
        setIsProgress(false);
    }

    function alternateSigninResponseHandler(res){
        if(res.code != 200)
            alert(res.message);
        else{
            localStorage.setItem("token", res.jwt);
            localStorage.setItem("loginEmail", alternateData.email.trim());
            window.location.replace("/home");
        }
        setIsProgress(false);
    }

    function forgotPasswordResponseHandler(res){
        alert(res.message || "Password reset instructions have been sent if this email is registered.");
        setIsProgress(false);
        if(res.code === 200){
            setForgotData({email: ""});
            setSigninPanel("password");
        }
    }

    function signupResponseHandler(res){
        alert(res.message);
        setIsProgress(false);
        if(res.code === 200){
            localStorage.setItem("signupProfile", JSON.stringify({
                fullname: signupData.fullname.trim(),
                email: signupData.email.trim(),
                phone: signupData.phone.trim(),
                role: signupData.role
            }));
        }
        setSignupData({
            fullname: "",
            phone: "",
            email: "",
            role: "1",
            password: "",
            retypepassword: ""
        });
        finput.current?.focus();
    }
    const loginCard = (
        <div className='container login-card' key={isSignin ? "signin" : "signup"}>
            <div className='container-header'>
                <label>{isSignin ? "Login": "Create Account"}</label>
                <img src={imgurl + "logo.png"} alt='' />
            </div>
            <div className='container-content'>
                {isSignin? 
                    <>
                    {signinPanel === "password" && (
                        <>
                        <label>Username*</label>
                        <div className='input-group'>
                            <img src={imgurl + "user.png"} alt='' />
                            <input type='text' ref={finput} className={errorData.username ? 'error' : ''} placeholder='Enter email id' autoComplete='off' name="username" value={signinData.username} onChange={(e)=>handleSigninInput(e)} />
                        </div>
                        <label>Password*</label>
                        <div className='input-group'>
                            <img src={imgurl + "padlock.png"} alt='' />
                            <input type='password' className={errorData.password ? 'error' : ''} placeholder='Enter password' name='password' value={signinData.password} onChange={(e)=>handleSigninInput(e)} />
                        </div>
                        <button onClick={()=>signin()}>Let's start</button>
                        <div className='auth-options'>
                            <button className='secondary-button' onClick={()=>{setSigninPanel("forgot"); setErrorData({});}}>Forgot Password</button>
                            <button className='secondary-button' onClick={()=>{setSigninPanel("alternate"); setErrorData({});}}>Alternate Sign In</button>
                        </div>
                        </>
                    )}
                    {signinPanel === "forgot" && (
                        <>
                        <label>Email Address*</label>
                        <div className='input-group'>
                            <img src={imgurl + "email.png"} alt='' />
                            <input type='text' ref={finput} className={errorData.forgotEmail ? 'error' : ''} placeholder='Enter registered email' autoComplete='off' name='email' value={forgotData.email} onChange={(e)=>handleForgotInput(e)} />
                        </div>
                        <button onClick={()=>sendPasswordReset()}>Send Reset Link</button>
                        <button className='plain-button' onClick={()=>{setSigninPanel("password"); setErrorData({});}}>Back to login</button>
                        </>
                    )}
                    {signinPanel === "alternate" && (
                        <>
                        <label>Email Address*</label>
                        <div className='input-group'>
                            <img src={imgurl + "email.png"} alt='' />
                            <input type='text' ref={finput} className={errorData.alternateEmail ? 'error' : ''} placeholder='Enter email id' autoComplete='off' name='email' value={alternateData.email} onChange={(e)=>handleAlternateInput(e)} />
                        </div>
                        <label>Access Code*</label>
                        <div className='input-group'>
                            <img src={imgurl + "padlock.png"} alt='' />
                            <input type='password' className={errorData.accessCode ? 'error' : ''} placeholder='Enter access code' autoComplete='off' name='accessCode' value={alternateData.accessCode} onChange={(e)=>handleAlternateInput(e)} />
                        </div>
                        <button onClick={()=>alternateSignin()}>Sign in with code</button>
                        <button className='plain-button' onClick={()=>{setSigninPanel("password"); setErrorData({});}}>Use password instead</button>
                        </>
                    )}
                    <label onClick={()=>switchWindow()}>Don't have an account? <span>Sign up</span></label>
                    </>
                :
                    <>
                    <label>Full Name*</label>
                    <div className='input-group'>
                        <img src={imgurl + "user.png"} alt='' />
                        <input type='text' ref={finput} className={errorData.fullname ? 'error' : ''}  placeholder='Enter full name' autoComplete='off' name='fullname' value={signupData.fullname} onChange={(e)=>handleSignupInput(e)} />
                    </div>
                    <label>Mobile Number*</label>
                    <div className='input-group'>
                        <img src={imgurl + "phone.png"} alt='' />
                        <input type='text' className={errorData.phone ? 'error' : ''} placeholder='Enter mobile number' autoComplete='off' name='phone' value={signupData.phone} onChange={(e)=>handleSignupInput(e)} />
                    </div>
                    <label>Email Address*</label>
                    <div className='input-group'>
                        <img src={imgurl + "email.png"} alt='' />
                        <input type='text' className={errorData.email ? 'error' : ''} placeholder='Enter email id' autoComplete='off' name='email' value={signupData.email} onChange={(e)=>handleSignupInput(e)} />
                    </div>
                    <label>Role*</label>
                    <div className='input-group'>
                        <img src={imgurl + "user.png"} alt='' />
                        <select className={errorData.role ? 'error' : ''} name='role' value={signupData.role} onChange={(e)=>handleSignupInput(e)}>
                            {roleOptions.map((role)=>(
                                <option key={role.role} value={role.role}>{role.rolename}</option>
                            ))}
                        </select>
                    </div>
                    <label>Password*</label>
                    <div className='input-group'>
                        <img src={imgurl + "padlock.png"} alt='' />
                        <input type='password' className={errorData.password ? 'error' : ''} placeholder='Enter password' autoComplete='off' name='password' value={signupData.password} onChange={(e)=>handleSignupInput(e)} />
                    </div>
                    <label>Re-type Password*</label>
                    <div className='input-group'>
                        <img src={imgurl + "padlock.png"} alt='' />
                        <input type='password' className={errorData.retypepassword ? 'error' : ''} placeholder='Re-type your password' autoComplete='off' name='retypepassword' value={signupData.retypepassword} onChange={(e)=>handleSignupInput(e)} />
                    </div>
                    <button onClick={()=>signup()}>Register</button>
                    <label onClick={()=>switchWindow()}>Already have an account? <span>Sign in</span></label>
                    </>
                }
            </div>
            <div className='container-footer'>Copyright 2500030890 .</div>
        </div>
    );

    return (
        <div className='app'>
            {booting && <BootScreen onComplete={() => setBooting(false)} />}
            <Cursor />
            <Navbar />
            <main className={booting ? 'site-main site-booting' : 'site-main'}>
                <LandingHero />
                <Features />
                <Stats />
                <HowItWorks />
                <section id='login' className='login-section'>
                    <div className='login-copy'>
                        <span>ACCESS NODE</span>
                        <h2>ENTER THE HUB</h2>
                        <p>Sign in to manage roles, users, tasks, progress states, and rewards from the operational dashboard.</p>
                    </div>
                    {loginCard}
                </section>
                <ParticleFooter />
            </main>
            <ProgressBar isProgress={isProgress}/>
        </div>
    );
}

export default App;
