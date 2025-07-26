-- Migration: Remove evolution_api_config table
-- This table is being removed as API configuration will now be handled via environment variables

-- Drop the evolution_api_config table
DROP TABLE IF EXISTS evolution_api_config;
