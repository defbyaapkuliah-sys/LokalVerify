// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title GulaTrace - pencatatan ketertelusuran gula kelapa (hanya HASH, tanpa data pribadi/foto/dokumen mentah)
/// @notice Prototipe pendidikan. Belum diaudit, jangan dipakai untuk dana nyata.
contract GulaTrace {
    enum Role { None, Produsen, Pemeriksa, Validator, Admin }
    enum Status { Registered, Inspected, Verified, Disputed, Rejected }

    struct Batch {
        address producer;
        bytes32 provenanceHash;   // hash data asal-usul
        bytes32 docHash;          // hash dokumen produksi
        bytes32 inspectionHash;   // hash hasil pemeriksaan lapangan
        uint64 producedAt;
        Status status;
        uint8 approvals;
        uint8 rejections;
        bool exists;
    }

    mapping(address => Role) public roles;
    mapping(string => Batch) private batches;
    mapping(string => mapping(address => bool)) public hasVoted; // 1 validator = 1 suara per batch
    uint8 public threshold = 2;                                   // minimal pengesahan

    event RoleSet(address indexed account, uint8 role);
    event BatchRegistered(string id, address indexed by, bytes32 provenanceHash, bytes32 docHash, uint64 producedAt);
    event InspectionRecorded(string id, address indexed by, bytes32 inspectionHash);
    event ValidationRecorded(string id, address indexed validator, bool approve, bytes32 noteHash);
    event DistributionRecorded(string id, address indexed by, bytes32 stepHash);
    event DisputeRaised(string id, address indexed by);
    event DisputeResolved(string id, address indexed by, bool approved);
    event StatusChanged(string id, uint8 status);

    modifier onlyRole(Role r) {
        require(roles[msg.sender] == r, "Peran tidak sesuai");
        _;
    }

    constructor() {
        roles[msg.sender] = Role.Admin;
        emit RoleSet(msg.sender, uint8(Role.Admin));
    }

    // ===== Admin =====
    function setRole(address account, Role role) external onlyRole(Role.Admin) {
        roles[account] = role;
        emit RoleSet(account, uint8(role));
    }

    function setThreshold(uint8 t) external onlyRole(Role.Admin) {
        require(t >= 2, "Minimal dua validator");
        threshold = t;
    }

    // ===== Produsen =====
    function registerBatch(string calldata id, bytes32 provenanceHash, bytes32 docHash, uint64 producedAt)
        external onlyRole(Role.Produsen)
    {
        require(bytes(id).length > 0 && bytes(id).length <= 32, "ID tidak valid");
        require(!batches[id].exists, "Batch sudah terdaftar");
        require(provenanceHash != bytes32(0), "Hash asal-usul kosong");
        require(producedAt > 0 && producedAt <= block.timestamp, "Tanggal produksi tidak valid");
        batches[id] = Batch(msg.sender, provenanceHash, docHash, bytes32(0), producedAt, Status.Registered, 0, 0, true);
        emit BatchRegistered(id, msg.sender, provenanceHash, docHash, producedAt);
    }

    function recordDistribution(string calldata id, bytes32 stepHash) external onlyRole(Role.Produsen) {
        require(batches[id].exists, "Batch tidak ditemukan");
        emit DistributionRecorded(id, msg.sender, stepHash);
    }

    // ===== Pemeriksa =====
    function recordInspection(string calldata id, bytes32 inspectionHash) external onlyRole(Role.Pemeriksa) {
        Batch storage b = batches[id];
        require(b.exists, "Batch tidak ditemukan");
        require(inspectionHash != bytes32(0), "Hash pemeriksaan kosong");
        require(b.status == Status.Registered || b.status == Status.Inspected, "Status tidak mengizinkan pemeriksaan");
        b.inspectionHash = inspectionHash;
        emit InspectionRecorded(id, msg.sender, inspectionHash);
        if (b.status == Status.Registered) _setStatus(id, b, Status.Inspected);
    }

    // ===== Validator =====
    function validateBatch(string calldata id, bool approve, bytes32 noteHash) external onlyRole(Role.Validator) {
        Batch storage b = batches[id];
        require(b.exists, "Batch tidak ditemukan");
        require(b.inspectionHash != bytes32(0), "Batch belum diperiksa");
        require(b.status == Status.Inspected, "Status tidak mengizinkan pengesahan");
        require(!hasVoted[id][msg.sender], "Validator sudah memberi suara");
        hasVoted[id][msg.sender] = true;
        if (approve) b.approvals++; else b.rejections++;
        emit ValidationRecorded(id, msg.sender, approve, noteHash);

        if (b.approvals > 0 && b.rejections > 0) _setStatus(id, b, Status.Disputed);      // beda pendapat = sengketa
        else if (b.approvals >= threshold) _setStatus(id, b, Status.Verified);
        else if (b.rejections >= threshold) _setStatus(id, b, Status.Rejected);
    }

    function raiseDispute(string calldata id) external {
        require(roles[msg.sender] == Role.Validator || roles[msg.sender] == Role.Admin, "Peran tidak sesuai");
        Batch storage b = batches[id];
        require(b.exists, "Batch tidak ditemukan");
        require(b.status != Status.Disputed, "Sudah dalam sengketa");
        emit DisputeRaised(id, msg.sender);
        _setStatus(id, b, Status.Disputed);
    }

    // ===== Admin: penyelesaian sengketa =====
    function resolveDispute(string calldata id, bool approved) external onlyRole(Role.Admin) {
        Batch storage b = batches[id];
        require(b.exists && b.status == Status.Disputed, "Batch tidak dalam sengketa");
        emit DisputeResolved(id, msg.sender, approved);
        _setStatus(id, b, approved ? Status.Verified : Status.Rejected);
    }

    // ===== Baca =====
    function getBatch(string calldata id) external view returns (
        address producer, bytes32 provenanceHash, bytes32 docHash, bytes32 inspectionHash,
        uint64 producedAt, uint8 status, uint8 approvals, uint8 rejections, bool exists
    ) {
        Batch storage b = batches[id];
        return (b.producer, b.provenanceHash, b.docHash, b.inspectionHash, b.producedAt, uint8(b.status), b.approvals, b.rejections, b.exists);
    }

    function _setStatus(string memory id, Batch storage b, Status s) private {
        b.status = s;
        emit StatusChanged(id, uint8(s));
    }
}
