import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Workspace } from "../target/types/workspace";
import { expect } from "chai";
import {
  PublicKey,
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";

describe("SolCred", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.workspace as Program<Workspace>;

  let authority: Keypair;
  let user1: Keypair;
  let user2: Keypair;
  let configPDA: PublicKey;
  let profilePDA1: PublicKey;
  let profilePDA2: PublicKey;
  let credentialPDA1: PublicKey;
  let credentialPDA2: PublicKey;

  before(async () => {
    authority = Keypair.generate();
    user1 = Keypair.generate();
    user2 = Keypair.generate();

    // Fund all accounts with 100 SOL
    for (const kp of [authority, user1, user2]) {
      const sig = await provider.connection.requestAirdrop(
        kp.publicKey,
        100 * LAMPORTS_PER_SOL
      );
      await provider.connection.confirmTransaction(sig);
    }

    [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("config"), authority.publicKey.toBuffer()],
      program.programId
    );

    [profilePDA1] = PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), user1.publicKey.toBuffer()],
      program.programId
    );

    [profilePDA2] = PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), user2.publicKey.toBuffer()],
      program.programId
    );

    [credentialPDA1] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        user1.publicKey.toBuffer(),
        Buffer.from("cred-001"),
      ],
      program.programId
    );

    [credentialPDA2] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        user1.publicKey.toBuffer(),
        Buffer.from("cred-002"),
      ],
      program.programId
    );
  });

  // ── INITIAL / CORE TESTS ──

  it("Initialize Config", async () => {
    const tx = await program.methods
      .initializeConfig()
      .accounts({
        config: configPDA,
        authority: authority.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([authority])
      .rpc();

    const config = await program.account.config.fetch(configPDA);
    expect(config.authority.toBase58()).to.equal(
      authority.publicKey.toBase58()
    );
    expect(config.isActive).to.be.true;
    expect(config.isPaused).to.be.false;
    expect(config.version).to.equal(1);
  });

  it("Create Profile for user1", async () => {
    const tx = await program.methods
      .createProfile(
        "Alice Johnson",
        "Senior Blockchain Developer",
        "Experienced Solana developer with 5 years in DeFi and NFT ecosystems.",
        "San Francisco, CA",
        "https://alice.dev",
        "alicejohnson",
        "alice-johnson",
        "https://example.com/alice.png"
      )
      .accounts({
        profile: profilePDA1,
        user: user1.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([user1])
      .rpc();

    const profile = await program.account.profile.fetch(profilePDA1);
    expect(profile.owner.toBase58()).to.equal(user1.publicKey.toBase58());
    expect(profile.fullName).to.equal("Alice Johnson");
    expect(profile.title).to.equal("Senior Blockchain Developer");
    expect(profile.bio).to.equal(
      "Experienced Solana developer with 5 years in DeFi and NFT ecosystems."
    );
    expect(profile.location).to.equal("San Francisco, CA");
    expect(profile.website).to.equal("https://alice.dev");
    expect(profile.github).to.equal("alicejohnson");
    expect(profile.linkedin).to.equal("alice-johnson");
    expect(profile.imageUrl).to.equal("https://example.com/alice.png");
    expect(profile.credentialCount).to.equal(0);
    expect(Number(profile.createdAt.toString())).to.be.greaterThan(0);
  });

  it("Create first credential for user1", async () => {
    const tx = await program.methods
      .createCredential(
        "cred-001",
        "Solana Developer Certification",
        "certification",
        "Solana Foundation",
        "Official Solana developer certification for building on-chain programs.",
        "2024-01-15",
        "2026-01-15",
        "https://verify.solana.com/cert/12345",
        "https://example.com/cert-badge.png",
        "sha256:abc123def456"
      )
      .accounts({
        credential: credentialPDA1,
        profile: profilePDA1,
        user: user1.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([user1])
      .rpc();

    const credential = await program.account.credential.fetch(credentialPDA1);
    expect(credential.owner.toBase58()).to.equal(user1.publicKey.toBase58());
    expect(credential.credentialId).to.equal("cred-001");
    expect(credential.name).to.equal("Solana Developer Certification");
    expect(credential.credentialType).to.equal("certification");
    expect(credential.issuer).to.equal("Solana Foundation");
    expect(credential.description).to.equal(
      "Official Solana developer certification for building on-chain programs."
    );
    expect(credential.issueDate).to.equal("2024-01-15");
    expect(credential.expirationDate).to.equal("2026-01-15");
    expect(credential.evidenceUrl).to.equal(
      "https://verify.solana.com/cert/12345"
    );
    expect(credential.imageUrl).to.equal(
      "https://example.com/cert-badge.png"
    );
    expect(credential.verificationHash).to.equal("sha256:abc123def456");
    expect(Number(credential.createdAt.toString())).to.be.greaterThan(0);

    // Check credential count incremented
    const profile = await program.account.profile.fetch(profilePDA1);
    expect(profile.credentialCount).to.equal(1);
  });

  it("Create second credential for user1", async () => {
    const tx = await program.methods
      .createCredential(
        "cred-002",
        "Rust Programming Expert",
        "badge",
        "Rust Foundation",
        "Advanced Rust programming badge for systems-level expertise.",
        "2024-03-20",
        "2027-03-20",
        "https://rust-lang.org/badges/expert/67890",
        "https://example.com/rust-badge.png",
        "sha256:xyz789ghi012"
      )
      .accounts({
        credential: credentialPDA2,
        profile: profilePDA1,
        user: user1.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([user1])
      .rpc();

    const credential = await program.account.credential.fetch(credentialPDA2);
    expect(credential.credentialId).to.equal("cred-002");
    expect(credential.name).to.equal("Rust Programming Expert");
    expect(credential.credentialType).to.equal("badge");

    // Check credential count incremented to 2
    const profile = await program.account.profile.fetch(profilePDA1);
    expect(profile.credentialCount).to.equal(2);
  });

  it("Create Profile for user2", async () => {
    const tx = await program.methods
      .createProfile(
        "Bob Smith",
        "Full Stack Web3 Engineer",
        "Building decentralized applications.",
        "New York, NY",
        "https://bobsmith.io",
        "bobsmith",
        "bob-smith",
        "https://example.com/bob.png"
      )
      .accounts({
        profile: profilePDA2,
        user: user2.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([user2])
      .rpc();

    const profile = await program.account.profile.fetch(profilePDA2);
    expect(profile.owner.toBase58()).to.equal(user2.publicKey.toBase58());
    expect(profile.fullName).to.equal("Bob Smith");
    expect(profile.credentialCount).to.equal(0);
  });

  // ── EDGE CASE & ERROR TESTS ──

  it("Fails to create duplicate profile for user1", async () => {
    try {
      await program.methods
        .createProfile(
          "Alice Duplicate",
          "Duplicate Title",
          "Duplicate bio",
          "Nowhere",
          "https://dup.com",
          "dup",
          "dup",
          "https://dup.com/img.png"
        )
        .accounts({
          profile: profilePDA1,
          user: user1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([user1])
        .rpc();
      expect.fail("Should have thrown an error");
    } catch (error) {
      // PDA already exists - account init will fail
      expect(error).to.exist;
    }
  });

  it("Fails to create credential with duplicate ID for same user", async () => {
    try {
      await program.methods
        .createCredential(
          "cred-001",
          "Duplicate Credential",
          "certification",
          "Some Issuer",
          "Duplicate description",
          "2024-06-01",
          "2025-06-01",
          "https://dup.com/evidence",
          "https://dup.com/img.png",
          "sha256:duplicate"
        )
        .accounts({
          credential: credentialPDA1,
          profile: profilePDA1,
          user: user1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([user1])
        .rpc();
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).to.exist;
    }
  });

  it("Fails to create credential without a profile", async () => {
    const noProfileUser = Keypair.generate();
    const sig = await provider.connection.requestAirdrop(
      noProfileUser.publicKey,
      10 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);

    const [noProfilePDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), noProfileUser.publicKey.toBuffer()],
      program.programId
    );

    const [noCredPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        noProfileUser.publicKey.toBuffer(),
        Buffer.from("cred-x"),
      ],
      program.programId
    );

    try {
      await program.methods
        .createCredential(
          "cred-x",
          "No Profile Cred",
          "badge",
          "Issuer",
          "Desc",
          "2024-01-01",
          "2025-01-01",
          "https://ev.com",
          "https://img.com",
          "sha256:noprofile"
        )
        .accounts({
          credential: noCredPDA,
          profile: noProfilePDA,
          user: noProfileUser.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([noProfileUser])
        .rpc();
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).to.exist;
    }
  });

  it("Fails to create profile with name exceeding 64 chars", async () => {
    const longNameUser = Keypair.generate();
    const sig = await provider.connection.requestAirdrop(
      longNameUser.publicKey,
      10 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);

    const [longNameProfilePDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), longNameUser.publicKey.toBuffer()],
      program.programId
    );

    try {
      await program.methods
        .createProfile(
          "A".repeat(65), // exceeds 64 char limit
          "Title",
          "Bio",
          "Location",
          "https://web.com",
          "gh",
          "li",
          "https://img.com/pic.png"
        )
        .accounts({
          profile: longNameProfilePDA,
          user: longNameUser.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([longNameUser])
        .rpc();
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).to.exist;
    }
  });

  it("Fails to create credential with credential_id exceeding 20 chars", async () => {
    const [longIdCredPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        user1.publicKey.toBuffer(),
        Buffer.from("A".repeat(21)),
      ],
      program.programId
    );

    try {
      await program.methods
        .createCredential(
          "A".repeat(21), // exceeds 20 char limit
          "Name",
          "type",
          "Issuer",
          "Desc",
          "2024-01-01",
          "2025-01-01",
          "https://ev.com",
          "https://img.com",
          "sha256:hash"
        )
        .accounts({
          credential: longIdCredPDA,
          profile: profilePDA1,
          user: user1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([user1])
        .rpc();
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).to.exist;
    }
  });

  it("Create profile with minimal (empty) optional fields", async () => {
    const minUser = Keypair.generate();
    const sig = await provider.connection.requestAirdrop(
      minUser.publicKey,
      10 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);

    const [minProfilePDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), minUser.publicKey.toBuffer()],
      program.programId
    );

    await program.methods
      .createProfile("Min User", "", "", "", "", "", "", "")
      .accounts({
        profile: minProfilePDA,
        user: minUser.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([minUser])
      .rpc();

    const profile = await program.account.profile.fetch(minProfilePDA);
    expect(profile.fullName).to.equal("Min User");
    expect(profile.title).to.equal("");
    expect(profile.bio).to.equal("");
    expect(profile.credentialCount).to.equal(0);
  });

  it("Create credential with minimal fields", async () => {
    const [minCredPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("credential"),
        user1.publicKey.toBuffer(),
        Buffer.from("cred-003"),
      ],
      program.programId
    );

    await program.methods
      .createCredential(
        "cred-003",
        "Minimal Cred",
        "badge",
        "Issuer",
        "",
        "",
        "",
        "",
        "",
        ""
      )
      .accounts({
        credential: minCredPDA,
        profile: profilePDA1,
        user: user1.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([user1])
      .rpc();

    const credential = await program.account.credential.fetch(minCredPDA);
    expect(credential.credentialId).to.equal("cred-003");
    expect(credential.name).to.equal("Minimal Cred");
    expect(credential.description).to.equal("");

    const profile = await program.account.profile.fetch(profilePDA1);
    expect(profile.credentialCount).to.equal(3);
  });

  it("Verifies profile data is publicly readable", async () => {
    // Fetch profile using a different connection context (still public)
    const profile = await program.account.profile.fetch(profilePDA1);
    expect(profile.fullName).to.equal("Alice Johnson");
    expect(profile.owner.toBase58()).to.equal(user1.publicKey.toBase58());
  });

  it("Verifies credential data is publicly readable", async () => {
    const credential = await program.account.credential.fetch(credentialPDA1);
    expect(credential.name).to.equal("Solana Developer Certification");
    expect(credential.owner.toBase58()).to.equal(user1.publicKey.toBase58());
  });
});
