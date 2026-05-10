use anchor_lang::prelude::*;

declare_id!("DP365oxexMrcLrGY3srK3NU33dZDLSBH2L7q126q1xWs");

#[program]
pub mod workspace {
    use super::*;

    // No initialize_config params needed beyond authority defaults
    // This program uses authority-based config PDA
    // authority: Pubkey, Program authority wallet, 9xQeW...Fin
    pub fn initialize_config(ctx: Context<InitializeConfig>) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.bump = ctx.bumps.config;
        config.authority = ctx.accounts.authority.key();
        config.is_active = true;
        config.is_paused = false;
        config.version = 1;
        Ok(())
    }

    pub fn create_profile(
        ctx: Context<CreateProfile>,
        full_name: String,
        title: String,
        bio: String,
        location: String,
        website: String,
        github: String,
        linkedin: String,
        image_url: String,
    ) -> Result<()> {
        require!(full_name.len() <= 64, ErrorCode::InvalidParameter);
        require!(title.len() <= 64, ErrorCode::InvalidParameter);
        require!(bio.len() <= 256, ErrorCode::InvalidParameter);
        require!(location.len() <= 64, ErrorCode::InvalidParameter);
        require!(website.len() <= 128, ErrorCode::InvalidParameter);
        require!(github.len() <= 64, ErrorCode::InvalidParameter);
        require!(linkedin.len() <= 64, ErrorCode::InvalidParameter);
        require!(image_url.len() <= 256, ErrorCode::InvalidParameter);

        let profile = &mut ctx.accounts.profile;
        profile.owner = ctx.accounts.user.key();
        profile.full_name = full_name;
        profile.title = title;
        profile.bio = bio;
        profile.location = location;
        profile.website = website;
        profile.github = github;
        profile.linkedin = linkedin;
        profile.image_url = image_url;
        profile.credential_count = 0;
        profile.created_at = Clock::get()?.unix_timestamp;
        profile.bump = ctx.bumps.profile;

        Ok(())
    }

    pub fn create_credential(
        ctx: Context<CreateCredential>,
        credential_id: String,
        name: String,
        credential_type: String,
        issuer: String,
        description: String,
        issue_date: String,
        expiration_date: String,
        evidence_url: String,
        image_url: String,
        verification_hash: String,
    ) -> Result<()> {
        require!(credential_id.len() <= 20, ErrorCode::InvalidParameter);
        require!(name.len() <= 128, ErrorCode::InvalidParameter);
        require!(credential_type.len() <= 32, ErrorCode::InvalidParameter);
        require!(issuer.len() <= 128, ErrorCode::InvalidParameter);
        require!(description.len() <= 512, ErrorCode::InvalidParameter);
        require!(issue_date.len() <= 16, ErrorCode::InvalidParameter);
        require!(expiration_date.len() <= 16, ErrorCode::InvalidParameter);
        require!(evidence_url.len() <= 256, ErrorCode::InvalidParameter);
        require!(image_url.len() <= 256, ErrorCode::InvalidParameter);
        require!(verification_hash.len() <= 128, ErrorCode::InvalidParameter);

        let credential = &mut ctx.accounts.credential;
        credential.owner = ctx.accounts.user.key();
        credential.credential_id = credential_id;
        credential.name = name;
        credential.credential_type = credential_type;
        credential.issuer = issuer;
        credential.description = description;
        credential.issue_date = issue_date;
        credential.expiration_date = expiration_date;
        credential.evidence_url = evidence_url;
        credential.image_url = image_url;
        credential.verification_hash = verification_hash;
        credential.created_at = Clock::get()?.unix_timestamp;
        credential.bump = ctx.bumps.credential;

        let profile = &mut ctx.accounts.profile;
        profile.credential_count = profile
            .credential_count
            .checked_add(1)
            .ok_or(ErrorCode::MathOverflow)?;

        Ok(())
    }
}

// ── Account Structs ──

#[account]
pub struct Config {
    pub bump: u8,
    pub authority: Pubkey,
    pub is_active: bool,
    pub is_paused: bool,
    pub version: u8,
}

impl Config {
    pub const LEN: usize = 1 + 32 + 1 + 1 + 1;
}

#[account]
pub struct Profile {
    pub owner: Pubkey,
    pub full_name: String,
    pub title: String,
    pub bio: String,
    pub location: String,
    pub website: String,
    pub github: String,
    pub linkedin: String,
    pub image_url: String,
    pub credential_count: u32,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
pub struct Credential {
    pub owner: Pubkey,
    pub credential_id: String,
    pub name: String,
    pub credential_type: String,
    pub issuer: String,
    pub description: String,
    pub issue_date: String,
    pub expiration_date: String,
    pub evidence_url: String,
    pub image_url: String,
    pub verification_hash: String,
    pub created_at: i64,
    pub bump: u8,
}

// ── Context Structs ──

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(
        init,
        seeds = [b"config", authority.key().as_ref()],
        bump,
        payer = authority,
        space = 8 + Config::LEN
    )]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CreateProfile<'info> {
    #[account(
        init,
        seeds = [b"profile", user.key().as_ref()],
        bump,
        payer = user,
        space = 1500
    )]
    pub profile: Account<'info, Profile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(credential_id: String)]
pub struct CreateCredential<'info> {
    #[account(
        init,
        seeds = [b"credential", user.key().as_ref(), credential_id.as_bytes()],
        bump,
        payer = user,
        space = 2000
    )]
    pub credential: Account<'info, Credential>,
    #[account(
        mut,
        seeds = [b"profile", user.key().as_ref()],
        bump = profile.bump,
        constraint = profile.owner == user.key() @ ErrorCode::Unauthorized
    )]
    pub profile: Account<'info, Profile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// ── Error Codes ──

#[error_code]
pub enum ErrorCode {
    #[msg("Math overflow occurred")]
    MathOverflow,
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Invalid parameter")]
    InvalidParameter,
}
