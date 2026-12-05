import { useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { signIn, resetPassword } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { Loader2, User, Lock, ArrowLeft, Shield } from 'lucide-react';
import { z } from 'zod';
import { motion } from 'framer-motion';
import schoolLogo from '@/assets/school-logo.jpeg';
import schoolVideo from '@/assets/school-video.mov';

const ADMIN_EMAIL = 'hassanmusanje703@gmail.com';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

function Login() {
  const { user, loading, isAdmin, isStudent, isTeacher } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<HTMLInputElement>(null);

  // Redirect if already logged in
  if (!loading && user) {
    if (isAdmin) return <Navigate to="/admin" replace />;
    if (isTeacher) return <Navigate to="/teacher" replace />;
    if (isStudent) return <Navigate to="/student" replace />;
  }


  const handleLogin = async () => {
    try {
      const validation = loginSchema.safeParse({ email, password });
      if (!validation.success) {
        toast({
          variant: 'destructive',
          title: 'Validation Error',
          description: validation.error.errors[0].message,
        });
        return;
      }

      setIsLoading(true);
      await signIn(email, password);
      toast({
        title: 'Welcome back!',
        description: 'You have been logged in successfully.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message || 'Invalid email or password',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotEmail) {
      toast({
        variant: 'destructive',
        title: 'Email Required',
        description: 'Please enter your email address',
      });
      return;
    }

    try {
      setIsLoading(true);
      await resetPassword(forgotEmail);
      toast({
        title: 'Check Your Email',
        description: 'Password reset instructions have been sent to your email.',
      });
      setShowForgotPassword(false);
      setForgotEmail('');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to send reset email',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-login-panel">
        <Loader2 className="h-12 w-12 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-16 bg-card border-b shadow-sm flex items-center justify-between px-4 sm:px-8 relative z-20">
        <div className="flex items-center gap-2.5">
          <img src={schoolLogo} alt="Mbogo College School" className="h-9 w-9 rounded-full border object-cover" />
          <div>
            <p className="text-sm font-extrabold leading-tight">MBOGO COLLEGE SCHOOL</p>
            <p className="text-[11px] text-muted-foreground leading-tight">Academic Analytics &amp; Results</p>
          </div>
        </div>
        <span className="hidden sm:inline rounded bg-primary px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-primary-foreground">SECURE PORTAL</span>
      </header>
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
      {/* Floating background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute w-72 h-72 rounded-full bg-primary/5 blur-3xl"
          animate={{ x: [0, 100, 0], y: [0, -50, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          style={{ top: '10%', left: '10%' }}
        />
        <motion.div
          className="absolute w-96 h-96 rounded-full bg-accent/5 blur-3xl"
          animate={{ x: [0, -80, 0], y: [0, 60, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          style={{ bottom: '10%', right: '10%' }}
        />
      </div>

      {/* Main Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        style={{ perspective: 1200 }}
        className="w-full max-w-5xl bg-card rounded-2xl border shadow-card overflow-hidden flex min-h-[550px] relative z-10"
      >
        
        {/* Left Panel - Welcome Section */}
        <div className="hidden md:flex md:w-1/2 bg-login-panel relative overflow-hidden">
          {/* Background Video */}
          <div className="absolute inset-0">
            <video 
              src={schoolVideo} 
              autoPlay 
              loop 
              muted 
              playsInline
              className="w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-login-panel/90 to-login-panel/70" />
          </div>
          
          {/* Curved Shape */}
          <div className="absolute inset-0">
            <motion.div
              className="absolute top-0 right-0 w-24 h-full bg-white/10 rounded-l-[80px]"
              initial={{ x: 100 }}
              animate={{ x: 0 }}
              transition={{ duration: 1, delay: 0.3 }}
            />
          </div>
          
          {/* Content */}
          <div className="relative z-10 flex flex-col items-center justify-center w-full p-8 text-white">
            {/* School Logo */}
            <motion.img 
              src={schoolLogo} 
              alt="Mbogo College School Logo" 
              className="h-24 w-24 rounded-full border-4 border-white/50 shadow-xl mb-6 bg-white"
              initial={{ scale: 0, rotateY: 180 }}
              animate={{ scale: 1, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.2, type: "spring" }}
              whileHover={{ scale: 1.1, rotateY: 15, boxShadow: "0 20px 40px rgba(0,0,0,0.3)" }}
            />
            
            <motion.h1
              className="text-3xl font-bold mb-2 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              Welcome to
            </motion.h1>
            <motion.h2
              className="text-2xl font-semibold mb-1 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              MBOGO COLLEGE SCHOOL
            </motion.h2>
            <motion.p
              className="text-white/80 text-sm mb-6 text-center italic"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              "Education is Value"
            </motion.p>
            
            <motion.p
              className="text-white/90 mb-2 text-center text-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              Student Results Portal
            </motion.p>
            <motion.p
              className="text-white/60 text-xs text-center max-w-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              Log in with your credentials to view your academic results. Contact the school administration if you need an account.
            </motion.p>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <motion.div
          className="flex-1 flex items-center justify-center p-8 md:p-12 bg-card"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {showForgotPassword ? (
            <div className="w-full max-w-sm space-y-6">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mb-4"
                onClick={() => setShowForgotPassword(false)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </Button>
              <h2 className="text-3xl font-bold text-center text-foreground">Reset Password</h2>
              <p className="text-muted-foreground text-center text-sm">
                Enter your email to receive reset instructions
              </p>
              
              <div className="space-y-4">
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="Email"
                    className="h-12 pl-4 pr-12 rounded-lg bg-muted/60 border focus:ring-2 focus:ring-login-panel"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isLoading) handleForgotPassword();
                    }}
                  />
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                </div>
                
                <Button
                  type="button"
                  className="w-full h-12 rounded-lg bg-login-panel hover:bg-login-panel-dark text-white font-semibold shadow-lg"
                  onClick={handleForgotPassword}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Send Reset Link
                </Button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-sm space-y-6">
              {/* Mobile Logo */}
              <div className="md:hidden flex flex-col items-center mb-4">
                <img 
                  src={schoolLogo} 
                  alt="Mbogo College School Logo" 
                  className="h-16 w-16 rounded-full border-2 border-login-panel/30 shadow-md bg-white"
                />
                <h3 className="text-login-panel font-semibold mt-2 text-center">Mbogo College School</h3>
              </div>

              <h2 className="text-3xl font-bold text-center text-foreground">Login</h2>
              <p className="text-muted-foreground text-center text-sm">
                Sign in to access your results
              </p>
              
              <div className="space-y-4">
                {/* Email Input */}
                <div className="relative">
                  <Input
                    type="email"
                    placeholder="Email"
                    className="h-12 pl-4 pr-12 rounded-lg bg-muted/60 border focus:ring-2 focus:ring-login-panel"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                </div>
                
                {/* Password Input */}
                <div className="relative">
                  <Input
                    ref={passwordRef}
                    type="password"
                    placeholder="Password"
                    className="h-12 pl-4 pr-12 rounded-lg bg-muted/60 border focus:ring-2 focus:ring-login-panel"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isLoading) {
                        handleLogin();
                      }
                    }}
                  />
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                </div>
                
                {/* Forgot Password */}
                <div className="text-center">
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                    onClick={() => setShowForgotPassword(true)}
                  >
                    Forgot Password?
                  </button>
                </div>
                
                {/* Login Button */}
                <Button
                  type="button"
                  className="w-full h-12 rounded-lg bg-primary hover:bg-login-panel-dark text-white font-semibold shadow-lg"
                  onClick={handleLogin}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Login
                </Button>

                {/* Admin Login */}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 rounded-lg border-login-panel text-login-panel font-semibold hover:bg-login-panel hover:text-white"
                  onClick={() => {
                    setEmail(ADMIN_EMAIL);
                    setPassword('');
                    setTimeout(() => passwordRef.current?.focus(), 0);
                    toast({
                      title: 'Administrator login',
                      description: 'Enter the admin password to continue.',
                    });
                  }}
                  disabled={isLoading}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Admin Login
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
      </div>
      <footer className="py-4 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Mbogo College School · "Education is Value"</footer>
    </div>
  );
}

export default Login;
