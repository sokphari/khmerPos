<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
                'data' => null,
            ], 401);
        }

        $userRole = strtolower(trim((string) ($user->role ?? '')));

        $allowedRoles = array_map(function ($role) {
            return strtolower(trim((string) $role));
        }, $roles);

        if (!$userRole || !in_array($userRole, $allowedRoles, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Your role is not allowed to use this feature.',
                'data' => [
                    'role' => $userRole,
                    'allowed_roles' => $allowedRoles,
                ],
            ], 403);
        }

        return $next($request);
    }
}