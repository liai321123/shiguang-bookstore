package com.shiguang.bookstore.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;

import java.util.Date;
import java.io.Serializable;

/**
 * 用户/管理员(User)实体类
 *
 * @author makejava
 * @since 2026-10-08 20:31:43
 */
public class User implements Serializable {
    private static final long serialVersionUID = -88105971995107450L;
/**
     * 自增主键：IdType.AUTO 交给数据库自增（同 Category，禁用 MP 默认雪花 ASSIGN_ID）
     */
    @TableId(type = IdType.AUTO)
    private Long id;
/**
     * 登录名
     */
    private String username;
/**
     * BCrypt 密文
     */
    private String password;
/**
     * 昵称
     */
    private String nickname;
/**
     * 头像 URL
     */
    private String avatar;
/**
     * 手机号
     */
    private String phone;
/**
     * READER/ADMIN
     */
    private String role;
/**
     * NORMAL/BANNED
     */
    private String status;
/**
     * 人格标签（INTJ…）
     */
    private String mbti;
/**
     * 专业/职业标签
     */
    private String major;
/**
     * STUDENT/WORKPLACE/TRANSITION
     */
    private String stage;
/**
     * 目标标签，逗号分隔
     */
    private String goalTags;
/**
     * 是否主动填写过标签
     */
    private Integer tagsConfirmed;
/**
     * 最近登录时间
     */
    private Date lastLoginTime;
/**
     * 创建时间
     */
    private Date createTime;
/**
     * 更新时间
     */
    private Date updateTime;
/**
     * 逻辑删除
     */
    private Integer isDeleted;


    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMbti() {
        return mbti;
    }

    public void setMbti(String mbti) {
        this.mbti = mbti;
    }

    public String getMajor() {
        return major;
    }

    public void setMajor(String major) {
        this.major = major;
    }

    public String getStage() {
        return stage;
    }

    public void setStage(String stage) {
        this.stage = stage;
    }

    public String getGoalTags() {
        return goalTags;
    }

    public void setGoalTags(String goalTags) {
        this.goalTags = goalTags;
    }

    public Integer getTagsConfirmed() {
        return tagsConfirmed;
    }

    public void setTagsConfirmed(Integer tagsConfirmed) {
        this.tagsConfirmed = tagsConfirmed;
    }

    public Date getLastLoginTime() {
        return lastLoginTime;
    }

    public void setLastLoginTime(Date lastLoginTime) {
        this.lastLoginTime = lastLoginTime;
    }

    public Date getCreateTime() {
        return createTime;
    }

    public void setCreateTime(Date createTime) {
        this.createTime = createTime;
    }

    public Date getUpdateTime() {
        return updateTime;
    }

    public void setUpdateTime(Date updateTime) {
        this.updateTime = updateTime;
    }

    public Integer getIsDeleted() {
        return isDeleted;
    }

    public void setIsDeleted(Integer isDeleted) {
        this.isDeleted = isDeleted;
    }

}

