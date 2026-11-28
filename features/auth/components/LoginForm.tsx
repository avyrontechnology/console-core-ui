"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginFormSchema, type LoginFormValues } from "@/features/auth/schema";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const rawCallback = searchParams.get("callbackUrl");
  const callbackUrl =
    rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
      ? rawCallback
      : "/dashboard";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const rememberMe = watch("rememberMe");

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const result = await signIn("credentials", {
        email: values.email.trim(),
        password: values.password,
        redirect: false,
      });

      if (result?.ok) {
        router.push(callbackUrl);
      } else {
        setAuthError("Invalid work email or password. Please verify your credentials.");
      }
    } catch {
      setAuthError("Unable to reach the authentication service. Please check your network.");
    }
  };

  return (
    <Card className="w-full max-w-md rounded-2xl border-stone-200/80 bg-white/85 shadow-[0_20px_60px_-15px_rgba(205,185,165,0.45),0_10px_25px_-5px_rgba(180,160,140,0.15)] backdrop-blur-xl">
      <CardHeader className="space-y-1 pb-4">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 font-bold text-xs text-white shadow-sm">
            CC
          </span>
          <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
            Console Core
          </span>
        </div>
        <CardTitle className="text-xl font-bold tracking-tight text-stone-900">
          Sign in to console
        </CardTitle>
        <CardDescription className="text-xs text-stone-500">
          Enter your authorized enterprise credentials to access the workspace.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4 pt-2">
          {authError && (
            <Alert variant="destructive" className="py-2.5">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs font-medium">{authError}</AlertDescription>
            </Alert>
          )}

          <Field>
            <FieldLabel htmlFor="email" className="text-xs font-medium text-stone-700">
              Work Email
            </FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="admin@organization.com"
              disabled={isSubmitting}
              className="h-9 px-3 text-xs bg-stone-50/60 border-stone-200 focus:bg-white focus:border-brand-500 transition-colors"
              {...register("email")}
            />
            {errors.email?.message && <FieldError>{errors.email.message}</FieldError>}
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password" className="text-xs font-medium text-stone-700">
                Password
              </FieldLabel>
            </div>
            <div className="relative flex items-center">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                disabled={isSubmitting}
                className="h-9 pr-9 pl-3 text-xs bg-stone-50/60 border-stone-200 focus:bg-white focus:border-brand-500 transition-colors"
                {...register("password")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                tabIndex={-1}
                className="absolute right-1 size-7 text-stone-400 hover:text-stone-700"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </Button>
            </div>
            {errors.password?.message && <FieldError>{errors.password.message}</FieldError>}
          </Field>

          <div className="flex items-center space-x-2 pt-1">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setValue("rememberMe", checked === true)}
              disabled={isSubmitting}
            />
            <label
              htmlFor="rememberMe"
              className="cursor-pointer text-xs font-medium text-stone-600 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Remember this device for 24 hours
            </label>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-2 pb-6">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-9 w-full font-medium text-xs bg-stone-900 text-white hover:bg-stone-800 shadow-md shadow-stone-900/10 transition-all"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                Authenticating…
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="ml-2 size-3.5" />
              </>
            )}
          </Button>

          <p className="text-center text-[0.6875rem] text-stone-400">
            Protected by Console Core Enterprise Access Management.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

export default LoginForm;
